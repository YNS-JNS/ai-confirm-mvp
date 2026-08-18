/* Orders : tableau des commandes de l'organisation, filtrable par statut. */

import { useState } from "react";
import { ago, eur, fmtDateTime, itemsSummary } from "../lib/engine";
import type { OrderStatus } from "../lib/types";
import { STATUS_LABEL } from "../lib/types";
import { nav, useAuth, useDB, useNow } from "../state";
import { Button, cx, EmptyState, Icon, StatusPill } from "../components/ui";

type Filter = OrderStatus | "ALL";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "ALL", label: "Toutes" },
  { key: "PENDING_CONFIRMATION", label: "En attente" },
  { key: "CONFIRMED", label: "Confirmées" },
  { key: "CANCELLED", label: "Annulées" },
];

export function OrdersPage() {
  const db = useDB();
  const auth = useAuth();
  const now = useNow(1000);
  const [filter, setFilter] = useState<Filter>("ALL");

  if (!auth) return null;
  const org = auth.org;

  const orders = db.orders
    .filter((o) => o.orgId === org.id)
    .sort((a, b) => b.createdAt - a.createdAt);
  const rows =
    filter === "ALL" ? orders : orders.filter((o) => o.status === filter);

  const countOf = (k: Filter) =>
    k === "ALL" ? orders.length : orders.filter((o) => o.status === k).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={cx(
                "rounded-full border px-3 py-1.5 text-xs font-semibold transition-all",
                filter === f.key
                  ? "border-pine-900 bg-pine-900 text-limey-300"
                  : "border-line bg-card text-inksoft hover:border-pine-300 hover:text-ink"
              )}
            >
              {f.label}
              <span
                className={cx(
                  "tabular ml-1.5 font-mono text-[10px]",
                  filter === f.key ? "text-limey-400/80" : "text-inksoft/70"
                )}
              >
                {countOf(f.key)}
              </span>
            </button>
          ))}
        </div>
        <p className="text-xs text-inksoft">
          Toutes les commandes sont isolées par organisation.
        </p>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon="package"
          title={filter === "ALL" ? "Aucune commande" : `Aucune commande « ${STATUS_LABEL[filter as OrderStatus]} »`}
          desc="Utilisez le bouton « Simuler une commande » en haut à droite pour recevoir une nouvelle commande COD du connecteur mock."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-line bg-card shadow-[0_1px_2px_rgba(23,37,31,0.05)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-line bg-pine-50/60 text-left text-[11px] font-semibold tracking-widest text-inksoft uppercase">
                  <th className="px-5 py-3">N°</th>
                  <th className="px-3 py-3">Client</th>
                  <th className="hidden px-3 py-3 md:table-cell">Articles</th>
                  <th className="px-3 py-3 text-right">Montant</th>
                  <th className="px-3 py-3">Statut</th>
                  <th className="hidden px-3 py-3 lg:table-cell">Date</th>
                  <th className="w-10 px-3 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {rows.map((o, i) => {
                  const items = db.orderItems.filter((it) => it.orderId === o.id);
                  return (
                    <tr
                      key={o.id}
                      onClick={() => nav({ page: "order", orderId: o.id })}
                      className="a-fade-up group cursor-pointer transition hover:bg-pine-50/70"
                      style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
                    >
                      <td className="px-5 py-3.5 font-mono text-[13px] font-semibold text-moss-700">
                        #{o.number}
                      </td>
                      <td className="px-3 py-3.5">
                        <p className="font-medium text-ink">{o.customerName}</p>
                        <p className="font-mono text-[11px] text-inksoft">
                          {o.customerPhone}
                        </p>
                      </td>
                      <td className="hidden max-w-[220px] truncate px-3 py-3.5 text-[13px] text-inksoft md:table-cell">
                        {itemsSummary(items)}
                      </td>
                      <td className="tabular px-3 py-3.5 text-right font-mono text-[13px] font-semibold text-ink">
                        {eur(o.total)}
                      </td>
                      <td className="px-3 py-3.5">
                        <StatusPill status={o.status} />
                      </td>
                      <td className="hidden px-3 py-3.5 text-xs whitespace-nowrap text-inksoft lg:table-cell">
                        <span title={fmtDateTime(o.createdAt)}>{ago(o.createdAt, now)}</span>
                      </td>
                      <td className="px-3 py-3.5">
                        <Icon
                          name="chevronRight"
                          className="h-4 w-4 text-pine-300 transition-transform group-hover:translate-x-0.5 group-hover:text-moss-600"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 text-[11px] text-inksoft">
        <Icon name="shield" className="h-3.5 w-3.5 text-moss-600" />
        Une DeliveryRequest ne peut être créée que pour une commande CONFIRMED —
        règle garantie par le CarrierService.
      </div>
    </div>
  );
}
