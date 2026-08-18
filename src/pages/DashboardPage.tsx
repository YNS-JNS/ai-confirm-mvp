/* Dashboard : KPIs, dernières commandes, à traiter, activité récente. */

import { useEffect, useState } from "react";
import { ago, eur, firstName } from "../lib/engine";
import { api } from "../lib/services";
import { nav, useAuth, useDB, useNow } from "../state";
import {
  Button,
  Card,
  cx,
  EmptyState,
  Icon,
  ModeChip,
  StatusPill,
  toast,
  type IconName,
} from "../components/ui";
import type { NotificationKind } from "../lib/types";

function useCountUp(target: number, dur = 750): number {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / dur);
      setV(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, dur]);
  return v;
}

function Kpi({
  label,
  value,
  icon,
  tone,
  suffix,
  bar,
}: {
  label: string;
  value: number;
  icon: IconName;
  tone: string;
  suffix?: string;
  bar?: number;
}) {
  const v = useCountUp(value);
  return (
    <div className="a-fade-up rounded-xl border border-line bg-card p-4 shadow-[0_1px_2px_rgba(23,37,31,0.05)] transition-shadow hover:shadow-[0_4px_16px_rgba(23,37,31,0.08)]">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold tracking-widest text-inksoft uppercase">
          {label}
        </span>
        <span className={cx("flex h-7 w-7 items-center justify-center rounded-lg", tone)}>
          <Icon name={icon} className="h-3.5 w-3.5" />
        </span>
      </div>
      <p className="tabular mt-2 font-display text-3xl font-bold tracking-tight text-ink">
        {v}
        {suffix && <span className="ml-0.5 text-lg text-inksoft">{suffix}</span>}
      </p>
      {bar !== undefined && (
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-pine-100">
          <div
            className="a-bar h-full rounded-full bg-moss-500"
            style={{ width: Math.round(bar * 100) + "%" }}
          />
        </div>
      )}
    </div>
  );
}

const NOTIF_ICON: Record<NotificationKind, IconName> = {
  ORDER: "store",
  CONFIRM: "check",
  CANCEL: "x",
  HANDOFF: "hand",
  DELIVERY: "truck",
  INFO: "bell",
};

export function DashboardPage() {
  const db = useDB();
  const auth = useAuth();
  const now = useNow(1000);
  const [simBusy, setSimBusy] = useState(false);

  if (!auth) return null;
  const { user, org } = auth;

  const orders = db.orders.filter((o) => o.orgId === org.id);
  const confirmed = orders.filter((o) => o.status === "CONFIRMED").length;
  const cancelled = orders.filter((o) => o.status === "CANCELLED").length;
  const pending = orders.filter((o) => o.status === "PENDING_CONFIRMATION").length;
  const resolved = confirmed + cancelled;
  const rate = resolved > 0 ? confirmed / resolved : null;
  const handoffs = db.workflowRuns.filter(
    (r) => r.orgId === org.id && r.status === "WAITING_HUMAN"
  ).length;

  const openConvs = db.conversations
    .filter((c) => c.orgId === org.id && c.status === "OPEN")
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 4);
  const notifications = db.notifications.filter((n) => n.orgId === org.id).slice(0, 5);
  const lastOrders = orders.slice(0, 5);

  const simulate = async () => {
    setSimBusy(true);
    try {
      const id = await api.simulateOrder();
      nav({ page: "order", orderId: id });
    } catch (e) {
      toast(e instanceof Error ? e.message : "Erreur", "err");
    } finally {
      setSimBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* entête */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-widest text-moss-700 uppercase">
            {org.name}
          </p>
          <h2 className="font-display text-2xl font-bold tracking-tight text-ink">
            Bonjour {firstName(user.name)}
          </h2>
        </div>
        <p className="text-xs text-inksoft">
          Pipeline <span className="font-mono">Commande → Workflow → IA → Livraison</span>
        </p>
      </div>

      {/* alerte handoff */}
      {handoffs > 0 && (
        <button
          onClick={() => nav({ page: "inbox" })}
          className="a-fade-up flex w-full items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-left transition hover:bg-blue-100"
        >
          <span className="dot-handoff flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
            <Icon name="hand" className="h-4.5 w-4.5" />
          </span>
          <span className="flex-1 text-sm font-medium text-blue-900">
            {handoffs} conversation{handoffs > 1 ? "s" : ""} en attente d'un agent
            humain — l'IA n'avait pas assez de confiance pour trancher.
          </span>
          <Icon name="arrowRight" className="h-4 w-4 text-blue-700" />
        </button>
      )}

      {orders.length === 0 ? (
        <EmptyState
          icon="package"
          title="Aucune commande pour le moment"
          desc="Simulez une commande COD : elle entrera dans le workflow de confirmation et l'agent IA contactera immédiatement le client."
          action={
            <Button variant="lime" size="lg" icon="plus" loading={simBusy} onClick={simulate}>
              Simuler votre première commande
            </Button>
          }
        />
      ) : (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            <Kpi label="Total commandes" value={orders.length} icon="package" tone="bg-pine-100 text-pine-800" />
            <Kpi label="Confirmées" value={confirmed} icon="check" tone="bg-moss-100 text-moss-700" />
            <Kpi label="Annulées" value={cancelled} icon="x" tone="bg-red-100 text-red-700" />
            <Kpi label="En attente" value={pending} icon="clock" tone="bg-amber-100 text-amber-800" />
            <Kpi
              label="Taux de confirmation"
              value={rate === null ? 0 : Math.round(rate * 100)}
              suffix="%"
              icon="zap"
              tone="bg-limey-200 text-limey-900"
              bar={rate ?? 0}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            {/* dernières commandes */}
            <Card
              title="Dernières commandes"
              subtitle="Les plus récentes reçues du connecteur"
              className="lg:col-span-2"
              bodyClassName="p-0"
              action={
                <Button size="sm" variant="ghost" onClick={() => nav({ page: "orders" })}>
                  Tout voir
                  <Icon name="chevronRight" className="h-3.5 w-3.5" />
                </Button>
              }
            >
              <div className="divide-y divide-line/70">
                {lastOrders.map((o, i) => (
                  <button
                    key={o.id}
                    onClick={() => nav({ page: "order", orderId: o.id })}
                    className="a-fade-up flex w-full items-center gap-3 px-5 py-3 text-left transition hover:bg-pine-50/70"
                    style={{ animationDelay: `${i * 50}ms` }}
                  >
                    <span className="font-mono text-sm font-semibold text-moss-700">
                      #{o.number}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink">
                        {o.customerName}
                      </span>
                      <span className="block text-[11px] text-inksoft">
                        {ago(o.createdAt, now)} · {o.city}
                      </span>
                    </span>
                    <span className="tabular hidden font-mono text-sm font-semibold text-ink sm:block">
                      {eur(o.total)}
                    </span>
                    <StatusPill status={o.status} />
                    <Icon name="chevronRight" className="h-4 w-4 text-pine-300" />
                  </button>
                ))}
              </div>
            </Card>

            <div className="space-y-4">
              {/* à traiter */}
              <Card
                title="À traiter"
                subtitle="Conversations ouvertes"
                bodyClassName="p-0"
                action={
                  <Button size="sm" variant="ghost" onClick={() => nav({ page: "inbox" })}>
                    Inbox
                    <Icon name="chevronRight" className="h-3.5 w-3.5" />
                  </Button>
                }
              >
                {openConvs.length === 0 ? (
                  <p className="flex items-center gap-2 px-5 py-6 text-sm text-inksoft">
                    <Icon name="check" className="h-4 w-4 text-moss-600" />
                    Tout est traité, aucune conversation ouverte.
                  </p>
                ) : (
                  <div className="divide-y divide-line/70">
                    {openConvs.map((c) => {
                      const o = db.orders.find((x) => x.id === c.orderId);
                      if (!o) return null;
                      return (
                        <button
                          key={c.id}
                          onClick={() => nav({ page: "inbox", orderId: c.orderId })}
                          className="flex w-full items-center gap-3 px-5 py-3 text-left transition hover:bg-pine-50/70"
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium text-ink">
                              {o.customerName}
                            </span>
                            <span className="block font-mono text-[11px] text-inksoft">
                              #{o.number} · {eur(o.total)}
                            </span>
                          </span>
                          <ModeChip conv={c} />
                        </button>
                      );
                    })}
                  </div>
                )}
              </Card>

              {/* activité */}
              <Card title="Activité récente" bodyClassName="p-0">
                {notifications.length === 0 ? (
                  <p className="px-5 py-6 text-sm text-inksoft">Aucune activité.</p>
                ) : (
                  <div className="divide-y divide-line/70">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        onClick={() =>
                          n.orderId && nav({ page: "order", orderId: n.orderId })
                        }
                        className="flex w-full items-start gap-2.5 px-5 py-2.5 text-left transition hover:bg-pine-50/70"
                      >
                        <span
                          className={cx(
                            "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md",
                            n.kind === "CONFIRM" || n.kind === "DELIVERY"
                              ? "bg-moss-100 text-moss-700"
                              : n.kind === "CANCEL"
                                ? "bg-red-100 text-red-700"
                                : n.kind === "HANDOFF"
                                  ? "bg-blue-100 text-blue-700"
                                  : "bg-pine-100 text-pine-700"
                          )}
                        >
                          <Icon name={NOTIF_ICON[n.kind]} className="h-3 w-3" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-medium text-ink">
                            {n.text}
                          </span>
                          <span className="text-[11px] text-inksoft">
                            {ago(n.createdAt, now)}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
