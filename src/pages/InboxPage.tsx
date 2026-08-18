/* Inbox : liste des conversations + panneau de traitement. */

import { useEffect, useState } from "react";
import { ago, revisionOf } from "../lib/engine";
import type { Conversation, Message } from "../lib/types";
import { nav, useAuth, useDB, useNow } from "../state";
import { ConversationPanel } from "../components/ConversationPanel";
import { Button, cx, EmptyState, Icon, ModeChip, StatusPill } from "../components/ui";

type Filter = "OPEN" | "HUMAN" | "CLOSED" | "ALL";

const TABS: { key: Filter; label: string }[] = [
  { key: "OPEN", label: "À traiter" },
  { key: "HUMAN", label: "Humain requis" },
  { key: "CLOSED", label: "Clôturées" },
  { key: "ALL", label: "Toutes" },
];

function matches(c: Conversation, f: Filter): boolean {
  if (f === "ALL") return true;
  if (f === "CLOSED") return c.status === "CLOSED";
  if (f === "HUMAN") return c.status === "OPEN" && c.mode === "HUMAN";
  return c.status === "OPEN";
}

function previewText(m: Message | undefined): string {
  if (!m) return "Conversation démarrée…";
  const prefix =
    m.author === "CUSTOMER" ? "Client : " : m.author === "AI" ? "IA : " : m.author === "HUMAN" ? "Agent : " : "";
  return prefix + m.text;
}

export function InboxPage({ initialOrderId }: { initialOrderId?: string }) {
  const db = useDB();
  const auth = useAuth();
  const now = useNow(1000);
  const rev = revisionOf();
  const [filter, setFilter] = useState<Filter>("OPEN");
  const [selected, setSelected] = useState<string | null>(initialOrderId ?? null);

  const orgId = auth?.org.id ?? "";
  const convs = db.conversations
    .filter((c) => c.orgId === orgId)
    .sort((a, b) => b.updatedAt - a.updatedAt);

  // sélection automatique : conserve le choix s'il est visible, sinon 1er élément
  useEffect(() => {
    const filtered = convs.filter((c) => matches(c, filter));
    setSelected((prev) =>
      prev && filtered.some((c) => c.orderId === prev)
        ? prev
        : (filtered[0]?.orderId ?? null)
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, rev, orgId]);

  if (!auth) return null;

  const filtered = convs.filter((c) => matches(c, filter));
  const lastByConv = new Map<string, Message>();
  for (const m of db.messages) {
    const prev = lastByConv.get(m.conversationId);
    if (!prev || m.createdAt >= prev.createdAt) lastByConv.set(m.conversationId, m);
  }
  const countOf = (f: Filter) => convs.filter((c) => matches(c, f)).length;

  const selOrder = selected ? db.orders.find((o) => o.id === selected) : undefined;
  const selConv = selected ? db.conversations.find((c) => c.orderId === selected) : undefined;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setFilter(t.key)}
            className={cx(
              "rounded-full border px-3 py-1.5 text-xs font-semibold transition-all",
              filter === t.key
                ? "border-pine-900 bg-pine-900 text-limey-300"
                : "border-line bg-card text-inksoft hover:border-pine-300 hover:text-ink"
            )}
          >
            {t.label}
            <span
              className={cx(
                "tabular ml-1.5 font-mono text-[10px]",
                filter === t.key ? "text-limey-400/80" : "text-inksoft/70"
              )}
            >
              {countOf(t.key)}
            </span>
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        {/* liste */}
        <div className="overflow-hidden rounded-xl border border-line bg-card shadow-[0_1px_2px_rgba(23,37,31,0.05)]">
          <div className="border-b border-line bg-pine-50/60 px-4 py-2.5 text-[11px] font-semibold tracking-widest text-inksoft uppercase">
            Conversations
          </div>
          <div className="max-h-[560px] divide-y divide-line/70 overflow-y-auto">
            {filtered.length === 0 && (
              <p className="px-4 py-10 text-center text-sm text-inksoft">
                Rien ici. Simulez une commande pour démarrer une conversation.
              </p>
            )}
            {filtered.map((c) => {
              const o = db.orders.find((x) => x.id === c.orderId);
              if (!o) return null;
              const active = selected === c.orderId;
              const last = lastByConv.get(c.id);
              return (
                <button
                  key={c.id}
                  onClick={() => setSelected(c.orderId)}
                  className={cx(
                    "block w-full px-4 py-3 text-left transition",
                    active ? "border-l-[3px] border-l-moss-600 bg-moss-50/60" : "border-l-[3px] border-l-transparent hover:bg-pine-50/70"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold text-ink">
                      {o.customerName}
                    </span>
                    <span className="shrink-0 text-[10px] text-inksoft">
                      {ago(c.updatedAt, now)}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-moss-700">#{o.number}</span>
                    <ModeChip conv={c} />
                  </div>
                  <p className="mt-1 truncate text-xs text-inksoft">
                    {previewText(last)}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* panneau */}
        {selOrder && selConv ? (
          <div className="a-fade-up rounded-xl border border-line bg-card shadow-[0_1px_2px_rgba(23,37,31,0.05)]">
            <div className="flex flex-wrap items-center gap-2.5 border-b border-line px-5 py-3">
              <span className="font-display text-[15px] font-semibold text-ink">
                {selOrder.customerName}
              </span>
              <span className="font-mono text-xs text-moss-700">#{selOrder.number}</span>
              <StatusPill status={selOrder.status} />
              <div className="ml-auto">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => nav({ page: "order", orderId: selOrder.id })}
                >
                  Voir la commande
                  <Icon name="chevronRight" className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
            <div className="p-5">
              <ConversationPanel orderId={selOrder.id} />
            </div>
          </div>
        ) : (
          <EmptyState
            icon="inbox"
            title="Aucune conversation sélectionnée"
            desc="Sélectionnez une conversation à gauche, ou simulez une nouvelle commande pour voir l'agent IA contacter le client."
          />
        )}
      </div>
    </div>
  );
}
