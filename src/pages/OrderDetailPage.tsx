/* Détail commande : infos, workflow, conversation, décisions IA, livraison. */

import { Fragment } from "react";
import { ago, eur, fmtDate, fmtDateTime } from "../lib/engine";
import type { WorkflowRun } from "../lib/types";
import { nav, useAuth, useDB, useNow } from "../state";
import { ConversationPanel } from "../components/ConversationPanel";
import {
  Button,
  Card,
  ConfidenceBar,
  cx,
  DecisionChip,
  EmptyState,
  Icon,
  StatusPill,
} from "../components/ui";

function Stepper({ run }: { run?: WorkflowRun }) {
  if (!run) return null;
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
      {run.steps.map((s, i) => {
        const isLast = i === run.steps.length - 1;
        const isCurrent = isLast && run.status !== "COMPLETED";
        const isConfirmedTerm = s.key === "confirmed";
        const isCancelledTerm = s.key === "cancelled";
        return (
          <Fragment key={s.key + i}>
            {i > 0 && (
              <span className="h-px w-5 shrink-0 bg-pine-200" aria-hidden="true" />
            )}
            <span
              className={cx(
                "flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors",
                isConfirmedTerm
                  ? "border-transparent bg-moss-600 text-white"
                  : isCancelledTerm
                    ? "border-transparent bg-red-600 text-white"
                    : isCurrent && run.status === "WAITING_HUMAN"
                      ? "border-blue-300 bg-blue-50 text-blue-800"
                      : isCurrent
                        ? "border-amber-300 bg-amber-50 text-amber-900"
                        : "border-transparent bg-pine-900 text-pine-100"
              )}
            >
              {isConfirmedTerm || isCancelledTerm ? (
                <Icon name={isConfirmedTerm ? "check" : "x"} className="h-3 w-3" />
              ) : isCurrent ? (
                <span
                  className={cx(
                    "h-1.5 w-1.5 rounded-full",
                    run.status === "WAITING_HUMAN"
                      ? "dot-handoff bg-blue-500"
                      : "dot-live bg-amber-500"
                  )}
                />
              ) : (
                <Icon name="check" className="h-3 w-3 text-limey-400" />
              )}
              {s.label}
            </span>
          </Fragment>
        );
      })}
    </div>
  );
}

export function OrderDetailPage({ orderId }: { orderId: string }) {
  const db = useDB();
  const auth = useAuth();
  const now = useNow(1000);

  if (!auth) return null;

  const order = db.orders.find((o) => o.id === orderId);
  if (!order) {
    return (
      <EmptyState
        icon="alert"
        title="Commande introuvable"
        desc="Cette commande n'existe pas (ou appartient à une autre organisation)."
        action={
          <Button variant="outline" icon="chevronLeft" onClick={() => nav({ page: "orders" })}>
            Retour aux commandes
          </Button>
        }
      />
    );
  }

  const items = db.orderItems.filter((i) => i.orderId === order.id);
  const run = db.workflowRuns.find((r) => r.orderId === order.id);
  const logs = db.aiDecisionLogs
    .filter((l) => l.orderId === order.id)
    .sort((a, b) => b.createdAt - a.createdAt);
  const delivery = db.deliveryRequests.find((d) => d.orderId === order.id);

  return (
    <div className="space-y-4">
      {/* entête */}
      <div className="a-fade-up flex flex-wrap items-center gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => nav({ page: "orders" })}
          aria-label="Retour"
        >
          <Icon name="chevronLeft" className="h-4 w-4" />
        </Button>
        <h2 className="font-display text-2xl font-bold tracking-tight text-ink">
          Commande <span className="font-mono text-moss-700">#{order.number}</span>
        </h2>
        <StatusPill status={order.status} />
        <span className="flex items-center gap-1.5 rounded-full border border-line bg-card px-2.5 py-0.5 text-[11px] font-semibold text-inksoft">
          <Icon name="store" className="h-3 w-3" /> MockShop
        </span>
        <span className="flex items-center gap-1.5 rounded-full border border-line bg-card px-2.5 py-0.5 text-[11px] font-semibold text-inksoft">
          <Icon name="banknote" className="h-3 w-3" /> Paiement à la livraison (COD)
        </span>
        <div className="ml-auto text-right">
          <p className="tabular font-display text-2xl font-bold tracking-tight text-ink">
            {eur(order.total)}
          </p>
          <p className="text-[11px] text-inksoft" title={fmtDateTime(order.createdAt)}>
            reçue {ago(order.createdAt, now)}
          </p>
        </div>
      </div>

      {/* stepper workflow */}
      <div className="a-fade-up rounded-xl border border-line bg-card px-4 py-3 shadow-[0_1px_2px_rgba(23,37,31,0.05)]">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold tracking-widest text-inksoft uppercase">
            <Icon name="flow" className="h-3.5 w-3.5 text-moss-600" />
            Workflow
          </span>
          <span className="font-mono text-[10px] text-inksoft">{run?.engine}</span>
        </div>
        <Stepper run={run} />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        {/* colonne infos */}
        <div className="space-y-4 lg:col-span-2">
          <Card title="Client" bodyClassName="p-5 space-y-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-pine-100 font-mono text-xs font-semibold text-pine-800">
                {order.customerName
                  .split(" ")
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase()}
              </span>
              <div>
                <p className="text-sm font-semibold text-ink">{order.customerName}</p>
                <p className="text-[11px] text-inksoft">Client {order.city}</p>
              </div>
            </div>
            <div className="space-y-2 text-sm">
              <p className="flex items-center gap-2.5 text-inksoft">
                <Icon name="phone" className="h-4 w-4 text-moss-600" />
                <span className="font-mono text-[13px] text-ink">{order.customerPhone}</span>
              </p>
              <p className="flex items-center gap-2.5 text-inksoft">
                <Icon name="mapPin" className="h-4 w-4 shrink-0 text-moss-600" />
                <span className="text-[13px] text-ink">
                  {order.customerAddress}, {order.city}
                </span>
              </p>
            </div>
          </Card>

          <Card title="Articles" subtitle={`${items.length} ligne${items.length > 1 ? "s" : ""}`} bodyClassName="p-0">
            <div className="divide-y divide-line/70">
              {items.map((it) => (
                <div key={it.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink">{it.name}</span>
                    <span className="font-mono text-[11px] text-inksoft">
                      {it.qty} × {eur(it.price)}
                    </span>
                  </span>
                  <span className="tabular font-mono text-sm font-semibold text-ink">
                    {eur(it.qty * it.price)}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between border-t border-line bg-pine-50/60 px-5 py-3">
              <span className="text-xs font-semibold tracking-widest text-inksoft uppercase">
                Total (COD)
              </span>
              <span className="tabular font-display text-lg font-bold text-ink">
                {eur(order.total)}
              </span>
            </div>
          </Card>

          <Card title="Livraison" subtitle="CarrierService · MockCarrier" bodyClassName="p-5">
            {delivery ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-lg font-bold tracking-tight text-moss-700">
                    {delivery.tracking}
                  </span>
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                    {delivery.status}
                  </span>
                </div>
                <div className="space-y-2 text-sm">
                  <p className="flex items-center gap-2.5 text-inksoft">
                    <Icon name="truck" className="h-4 w-4 text-moss-600" />
                    <span className="text-[13px] text-ink">MockCarrier — ramassage programmé</span>
                  </p>
                  <p className="flex items-center gap-2.5 text-inksoft">
                    <Icon name="mapPin" className="h-4 w-4 shrink-0 text-moss-600" />
                    <span className="text-[13px] text-ink">{delivery.address}</span>
                  </p>
                  <p className="flex items-center gap-2.5 text-inksoft">
                    <Icon name="clock" className="h-4 w-4 text-moss-600" />
                    <span className="text-[13px] text-ink">
                      Livraison estimée le {fmtDate(delivery.eta)}
                    </span>
                  </p>
                </div>
              </div>
            ) : (
              <div
                className={cx(
                  "flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-xs leading-relaxed",
                  order.status === "CANCELLED"
                    ? "border-red-200 bg-red-50 text-red-800"
                    : "border-line bg-pine-50/70 text-inksoft"
                )}
              >
                <Icon
                  name={order.status === "CANCELLED" ? "x" : "truck"}
                  className="mt-0.5 h-4 w-4 shrink-0"
                />
                {order.status === "CANCELLED" ? (
                  <span>
                    Aucune DeliveryRequest — la commande est annulée. Le CarrierService
                    refuse toute création hors statut <strong>CONFIRMED</strong> (règle PRD).
                  </span>
                ) : (
                  <span>
                    Aucune DeliveryRequest pour le moment. Elle sera créée
                    automatiquement dès que la commande passera <strong>CONFIRMED</strong>.
                  </span>
                )}
              </div>
            )}
          </Card>
        </div>

        {/* colonne conversation + IA */}
        <div className="space-y-4 lg:col-span-3">
          <Card
            title="Conversation"
            subtitle="Workflow : attente de la réponse client → analyse IA"
            bodyClassName="p-5"
          >
            <ConversationPanel orderId={order.id} />
          </Card>

          <Card
            title="Journal des décisions IA"
            subtitle="AIDecisionLog — chaque analyse est tracée"
            bodyClassName="p-0"
          >
            {logs.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-inksoft">
                Aucune analyse pour le moment — l'IA attend la première réponse du client.
              </p>
            ) : (
              <div className="divide-y divide-line/70">
                {logs.map((l) => (
                  <div key={l.id} className="a-fade-up px-5 py-4">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <DecisionChip decision={l.decision} confidence={l.confidence} />
                      <span className="text-[11px] text-inksoft">
                        {ago(l.createdAt, now)}
                      </span>
                      <span className="ml-auto font-mono text-[10px] text-inksoft">
                        signaux +{l.scores.confirm} / −{l.scores.cancel}
                      </span>
                    </div>
                    <blockquote className="mb-2 border-l-2 border-pine-200 pl-3 text-sm text-ink italic">
                      « {l.input} »
                    </blockquote>
                    <ConfidenceBar value={l.confidence} />
                    <p className="mt-2 text-xs leading-relaxed text-inksoft">{l.reasoning}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
