/* Settings : organisation, seuil IA, intégrations, zone démo. */

import { useState } from "react";
import { fmtDate, pct } from "../lib/engine";
import { activeConnector, api, CarrierService } from "../lib/services";
import { useAuth, useDB } from "../state";
import { Button, Card, cx, Field, Icon, Input } from "../components/ui";

export function SettingsPage() {
  const db = useDB();
  const auth = useAuth();
  const [orgName, setOrgName] = useState<string | null>(null);
  const [resetArmed, setResetArmed] = useState(false);

  if (!auth) return null;
  const { user, org } = auth;

  const threshold = org.settings.aiThreshold;
  const singleSignal = 0.82; // confiance typique d'un « oui » seul
  const wouldEscalate = threshold > singleSignal;

  const changeThreshold = (v: number) => {
    api.setAiThreshold(org.id, v);
  };

  const saveOrg = () => {
    if (orgName !== null) api.updateOrgName(org.id, orgName);
  };

  const doReset = () => {
    if (!resetArmed) {
      setResetArmed(true);
      setTimeout(() => setResetArmed(false), 3500);
      return;
    }
    api.resetDemo();
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {/* organisation */}
      <Card title="Organisation" subtitle={`Créée le ${fmtDate(org.createdAt)} · toutes les données sont isolées par organisation`}>
        <div className="space-y-4">
          <Field label="Nom de l'organisation">
            <Input
              value={orgName ?? org.name}
              onChange={(e) => setOrgName(e.target.value)}
              placeholder="Nom de votre boutique"
            />
          </Field>
          <div className="flex items-center gap-2">
            <Button onClick={saveOrg} disabled={orgName === null || orgName.trim() === ""}>
              Enregistrer
            </Button>
            <span className="font-mono text-[11px] text-inksoft">id : {org.id.slice(0, 14)}…</span>
          </div>
          <div className="rounded-lg border border-line bg-pine-50/60 p-3">
            <p className="mb-1.5 text-[10px] font-bold tracking-widest text-inksoft uppercase">Profil connecté</p>
            <p className="text-sm font-semibold text-ink">{user.name}</p>
            <p className="font-mono text-xs text-inksoft">{user.email}</p>
          </div>
        </div>
      </Card>

      {/* IA */}
      <Card
        title="Agent IA"
        subtitle="Seuil de confiance minimal pour trancher sans humain"
      >
        <div className="space-y-4">
          <div>
            <div className="mb-2 flex items-end justify-between">
              <span className="text-xs font-semibold tracking-widest text-inksoft uppercase">
                Seuil de confiance
              </span>
              <span className="tabular font-display text-2xl font-bold text-moss-700">
                {pct(threshold)}
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={0.95}
              step={0.05}
              value={threshold}
              onChange={(e) => changeThreshold(parseFloat(e.target.value))}
              className="w-full accent-moss-600"
            />
            <div className="mt-1 flex justify-between font-mono text-[10px] text-inksoft">
              <span>50 % · plus autonome</span>
              <span>95 % · plus prudent</span>
            </div>
          </div>
          <div
            className={cx(
              "rounded-lg border px-3.5 py-3 text-xs leading-relaxed",
              wouldEscalate
                ? "border-blue-200 bg-blue-50 text-blue-900"
                : "border-moss-200 bg-moss-50 text-moss-800"
            )}
          >
            <p className="mb-1 flex items-center gap-1.5 font-bold">
              <Icon name={wouldEscalate ? "hand" : "spark"} className="h-3.5 w-3.5" />
              Conséquence immédiate
            </p>
            Une réponse à un seul signal clair (ex. « oui » ≈ 82 % de confiance) sera{" "}
            {wouldEscalate ? (
              <strong>transférée à un agent humain</strong>
            ) : (
              <strong>tranchée automatiquement par l'IA</strong>
            )}
            . En dessous de 45 %, l'IA demande d'abord une clarification, puis transmet
            à un humain si l'ambiguïté persiste.
          </div>
          <p className="text-[11px] leading-relaxed text-inksoft">
            MVP : analyse lexicale (confirmation / annulation / clarification / handoff).
            L'upsell, la négociation et la voix arrivent plus tard, derrière le même contrat.
          </p>
        </div>
      </Card>

      {/* intégrations */}
      <Card title="Intégrations" subtitle="Connecteurs e-commerce et transporteurs">
        <div className="space-y-3">
          <div className="flex items-center gap-3 rounded-lg border border-line bg-pine-50/50 p-3.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-pine-900 text-limey-300">
              <Icon name="store" className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">{activeConnector.label}</p>
              <p className="text-xs text-inksoft">
                Génère des commandes COD réalistes pour la démo.
              </p>
            </div>
            <span className="rounded-full bg-moss-100 px-2.5 py-1 text-[10px] font-bold tracking-widest text-moss-700 uppercase">
              Actif
            </span>
          </div>
          <div className="flex items-center gap-3 rounded-lg border border-dashed border-line p-3.5 opacity-75">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-pine-100 text-pine-600">
              <Icon name="store" className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">Shopify</p>
              <p className="font-mono text-[11px] text-inksoft">
                Bientôt — implémenter l'interface <span className="font-semibold">EcommerceConnector</span>.
              </p>
            </div>
            <span className="rounded-full bg-pine-100 px-2.5 py-1 text-[10px] font-bold tracking-widest text-inksoft uppercase">
              À venir
            </span>
          </div>
          <div className="flex items-center gap-3 rounded-lg border border-line bg-pine-50/50 p-3.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-pine-900 text-limey-300">
              <Icon name="truck" className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">{CarrierService.label}</p>
              <p className="text-xs text-inksoft">
                Crée les DeliveryRequests à la confirmation (garde-fou : CONFIRMED exigé).
              </p>
            </div>
            <span className="rounded-full bg-moss-100 px-2.5 py-1 text-[10px] font-bold tracking-widest text-moss-700 uppercase">
              Actif
            </span>
          </div>
        </div>
      </Card>

      {/* zone démo */}
      <Card title="Zone de démonstration" subtitle="Données stockées localement dans ce navigateur">
        <div className="space-y-4">
          <div className="rounded-lg border border-line bg-pine-50/60 p-3.5 text-xs leading-relaxed text-inksoft">
            <p className="mb-1 flex items-center gap-1.5 font-bold text-ink">
              <Icon name="alert" className="h-3.5 w-3.5 text-amber-600" />
              Prototype frontend autonome
            </p>
            Ce MVP simule le backend (auth JWT, multi-tenant, workflow, IA, carrier) dans
            le navigateur. La couche services reprend l'architecture modulaire cible —
            chaque module pourra pointer vers l'API réelle sans changer l'interface.
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={resetArmed ? "danger" : "dangerGhost"}
              icon={resetArmed ? "alert" : "refresh"}
              onClick={doReset}
            >
              {resetArmed
                ? "Cliquez encore pour confirmer"
                : "Réinitialiser les données de démo"}
            </Button>
            <span className="text-[11px] text-inksoft">
              {db.orders.length} commandes · {db.messages.length} messages stockés
            </span>
          </div>
        </div>
      </Card>
    </div>
  );
}
