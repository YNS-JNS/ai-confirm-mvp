/* Workflows : visualisation du workflow fixe, moteur, invariants, runs. */

import { ago, duration } from "../lib/engine";
import { STEP_LABEL, workflowEngine } from "../lib/services";
import { useAuth, useDB, useNow } from "../state";
import { Card, cx, Icon, RunChip, type IconName } from "../components/ui";

const MAIN_NODES: { key: string; icon: IconName; label: string; desc: string }[] = [
  { key: "order_created", icon: "store", label: "Commande créée", desc: "EcommerceConnector" },
  { key: "send_confirmation", icon: "send", label: "Message de confirmation", desc: "WhatsApp (mock)" },
  { key: "wait_response", icon: "clock", label: "Attente réponse", desc: "le client répond" },
  { key: "ai_analysis", icon: "spark", label: "Analyse IA", desc: "intent + confiance" },
  { key: "gateway", icon: "flow", label: "Passerelle", desc: "décision structurée" },
];

const BRANCHES: { key: string; icon: IconName; label: string; desc: string; cls: string; iconCls: string }[] = [
  {
    key: "confirmed",
    icon: "check",
    label: "CONFIRMED",
    desc: "CarrierService.createDeliveryRequest",
    cls: "border-moss-300 bg-moss-50",
    iconCls: "bg-moss-600 text-white",
  },
  {
    key: "cancelled",
    icon: "x",
    label: "CANCELLED",
    desc: "aucune livraison créée",
    cls: "border-red-300 bg-red-50",
    iconCls: "bg-red-600 text-white",
  },
  {
    key: "human_review",
    icon: "hand",
    label: "HANDOFF humain",
    desc: "si confiance < seuil",
    cls: "border-blue-300 bg-blue-50",
    iconCls: "bg-blue-600 text-white",
  },
];

const INVARIANTS = [
  {
    title: "DeliveryRequest ⇐ CONFIRMED uniquement",
    desc: "Le CarrierService lève une erreur bloquante si la commande n'est pas confirmée. Il est techniquement impossible de créer une livraison sinon.",
  },
  {
    title: "Statuts terminaux verrouillés",
    desc: "Une commande CONFIRMED ou CANCELLED ne peut plus changer d'état — ni par l'IA, ni par un agent.",
  },
  {
    title: "Isolation multi-tenant",
    desc: "Chaque lecture et écriture est filtrée par organisation : les données d'une boutique ne sont jamais visibles d'une autre.",
  },
];

export function WorkflowsPage() {
  const db = useDB();
  const auth = useAuth();
  const now = useNow(1000);

  if (!auth) return null;
  const org = auth.org;

  const runs = db.workflowRuns
    .filter((r) => r.orgId === org.id)
    .sort((a, b) => b.startedAt - a.startedAt);
  const activeSteps = new Set(
    runs.filter((r) => r.status !== "COMPLETED").map((r) => r.currentStep)
  );
  const anyActive = activeSteps.size > 0;

  return (
    <div className="space-y-4">
      {/* diagramme */}
      <Card
        title="Workflow de confirmation"
        subtitle="Workflow fixe du MVP — codé côté moteur, prêt à être remplacé par un éditeur BPMN"
        action={
          anyActive ? (
            <span className="flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-900">
              <span className="dot-live h-1.5 w-1.5 rounded-full bg-amber-500" />
              Exécution en cours
            </span>
          ) : (
            <span className="flex items-center gap-1.5 rounded-full border border-line bg-pine-50 px-2.5 py-1 text-[11px] font-semibold text-inksoft">
              <span className="h-1.5 w-1.5 rounded-full bg-moss-500" />
              Au repos
            </span>
          )
        }
      >
        <div className="overflow-x-auto pb-2">
          <div className="flex min-w-max items-center gap-2">
            {MAIN_NODES.map((n, i) => {
              const active = activeSteps.has(n.key);
              return (
                <div key={n.key} className="flex items-center gap-2">
                  <div
                    className={cx(
                      "relative flex w-40 flex-col items-center gap-1.5 rounded-xl border px-3 py-3.5 text-center transition-all",
                      active
                        ? "border-amber-400 bg-amber-50 ring-2 ring-amber-300/50"
                        : "border-line bg-card"
                    )}
                  >
                    {active && (
                      <span className="dot-live absolute top-2 right-2 h-2 w-2 rounded-full bg-amber-500" />
                    )}
                    <span
                      className={cx(
                        "flex h-8 w-8 items-center justify-center rounded-lg",
                        active ? "bg-amber-500 text-white" : "bg-pine-900 text-limey-300"
                      )}
                    >
                      <Icon name={n.icon} className="h-4 w-4" />
                    </span>
                    <span className="text-xs leading-tight font-semibold text-ink">{n.label}</span>
                    <span className="font-mono text-[9px] text-inksoft">{n.desc}</span>
                  </div>
                  {i < MAIN_NODES.length - 1 && (
                    <Icon
                      name="arrowRight"
                      className={cx("h-4 w-4 shrink-0", anyActive ? "animate-pulse text-amber-500" : "text-pine-300")}
                    />
                  )}
                </div>
              );
            })}

            <div className="ml-1 flex flex-col gap-2">
              {BRANCHES.map((b) => {
                const active = activeSteps.has(b.key);
                return (
                  <div
                    key={b.key}
                    className={cx(
                      "flex w-56 items-center gap-2.5 rounded-xl border px-3 py-2 transition-all",
                      b.cls,
                      active && "ring-2 ring-blue-300/60"
                    )}
                  >
                    <span className={cx("flex h-7 w-7 shrink-0 items-center justify-center rounded-lg", b.iconCls)}>
                      <Icon name={b.icon} className="h-3.5 w-3.5" />
                    </span>
                    <span>
                      <span className="block font-mono text-[11px] font-bold text-ink">{b.label}</span>
                      <span className="block font-mono text-[9px] text-inksoft">{b.desc}</span>
                    </span>
                    {active && <span className="dot-handoff ml-auto h-2 w-2 rounded-full bg-blue-500" />}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* moteur */}
        <Card title="Moteur de workflow" subtitle="Architecture modulaire — chaque brique est remplaçable">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-pine-900 px-3 py-1.5 font-mono text-xs font-semibold text-limey-300">
                {workflowEngine.id}
              </span>
              <span className="rounded-full bg-moss-100 px-2 py-0.5 text-[10px] font-bold tracking-widest text-moss-700 uppercase">
                actif
              </span>
            </div>
            <p className="text-sm leading-relaxed text-inksoft">{workflowEngine.description}</p>
            <div className="rounded-lg border border-line bg-pine-50/60 p-3">
              <p className="mb-2 text-[10px] font-bold tracking-widest text-inksoft uppercase">
                Contrat AIService (inchangé lors du passage au LLM)
              </p>
              <pre className="overflow-x-auto font-mono text-[11px] leading-relaxed text-pine-800">
{`AIService.analyze(order, conversation, message)
→ {
  "decision": "CONFIRM | CANCEL | CLARIFY | HANDOFF",
  "confidence": 0.95,
  "message": "..."
}`}
              </pre>
            </div>
            <p className="text-xs leading-relaxed text-inksoft">
              Le MVP n'inclut volontairement ni upsell, ni négociation, ni modification
              de commande, ni voice AI — ces capacités s'ajouteront derrière ce même
              contrat de décision.
            </p>
          </div>
        </Card>

        {/* invariants */}
        <Card title="Invariants métier garantis" subtitle="Règles issues du PRD, appliquées dans les services">
          <ul className="space-y-3">
            {INVARIANTS.map((inv) => (
              <li key={inv.title} className="flex items-start gap-3 rounded-lg border border-line bg-pine-50/50 p-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-moss-600 text-white">
                  <Icon name="shield" className="h-4 w-4" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-ink">{inv.title}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-inksoft">{inv.desc}</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* exécutions */}
      <Card title="Exécutions (WorkflowRun)" subtitle={`${runs.length} run${runs.length > 1 ? "s" : ""} pour ${org.name}`} bodyClassName="p-0">
        {runs.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-inksoft">
            Aucune exécution — simulez une commande pour lancer le workflow.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-sm">
              <thead>
                <tr className="border-b border-line bg-pine-50/60 text-left text-[11px] font-semibold tracking-widest text-inksoft uppercase">
                  <th className="px-5 py-3">Run</th>
                  <th className="px-3 py-3">Commande</th>
                  <th className="px-3 py-3">Étape actuelle</th>
                  <th className="px-3 py-3">Chemin</th>
                  <th className="px-3 py-3">Statut</th>
                  <th className="px-3 py-3">Début</th>
                  <th className="px-3 py-3">Durée</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {runs.map((r) => {
                  const o = db.orders.find((x) => x.id === r.orderId);
                  return (
                    <tr key={r.id} className="transition hover:bg-pine-50/70">
                      <td className="px-5 py-3 font-mono text-[11px] text-inksoft">
                        {r.id.slice(0, 12)}…
                      </td>
                      <td className="px-3 py-3 font-mono text-[13px] font-semibold text-moss-700">
                        #{o?.number ?? "—"}
                      </td>
                      <td className="px-3 py-3 text-[13px] text-ink">
                        {STEP_LABEL[r.currentStep] ?? r.currentStep}
                      </td>
                      <td className="px-3 py-3">
                        {r.path ? (
                          <span
                            className={cx(
                              "rounded-md px-2 py-0.5 font-mono text-[11px] font-bold",
                              r.path === "CONFIRM" ? "bg-moss-100 text-moss-800" : "bg-red-100 text-red-700"
                            )}
                          >
                            {r.path}
                          </span>
                        ) : (
                          <span className="text-xs text-inksoft">—</span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <RunChip run={r} />
                      </td>
                      <td className="px-3 py-3 text-xs whitespace-nowrap text-inksoft">
                        {ago(r.startedAt, now)}
                      </td>
                      <td className="tabular px-3 py-3 font-mono text-xs text-inksoft">
                        {duration(r.startedAt, r.finishedAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
