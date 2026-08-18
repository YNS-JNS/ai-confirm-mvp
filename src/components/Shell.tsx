/* Coquille applicative : sidebar, topbar, notifications, actions globales. */

import { useState, type ReactNode } from "react";
import { ago } from "../lib/engine";
import { api } from "../lib/services";
import type { NotificationKind } from "../lib/types";
import { nav, useAuth, useDB, useNow, useRoute, type Route } from "../state";
import { Button, cx, Icon, toast, type IconName } from "./ui";

const NAV: { page: Route["page"]; label: string; icon: IconName }[] = [
  { page: "dashboard", label: "Dashboard", icon: "grid" },
  { page: "orders", label: "Orders", icon: "package" },
  { page: "inbox", label: "Inbox", icon: "inbox" },
  { page: "workflows", label: "Workflows", icon: "flow" },
  { page: "settings", label: "Settings", icon: "gear" },
];

const KIND_ICON: Record<NotificationKind, IconName> = {
  ORDER: "store",
  CONFIRM: "check",
  CANCEL: "x",
  HANDOFF: "hand",
  DELIVERY: "truck",
  INFO: "bell",
};

const PAGE_TITLE: Record<Route["page"], string> = {
  dashboard: "Dashboard",
  orders: "Orders",
  order: "Détail commande",
  inbox: "Inbox",
  workflows: "Workflows",
  settings: "Settings",
};

function SidebarItem({
  icon,
  label,
  active,
  badge,
  alertDot,
  onClick,
}: {
  icon: IconName;
  label: string;
  active: boolean;
  badge?: number;
  alertDot?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cx(
        "group relative flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150",
        active
          ? "bg-pine-800 text-limey-300"
          : "text-pine-300 hover:bg-pine-900 hover:text-pine-100"
      )}
      title={label}
    >
      {active && (
        <span className="absolute top-1/2 -left-2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-limey-400" />
      )}
      <span className="relative shrink-0">
        <Icon name={icon} className="h-[18px] w-[18px]" />
        {alertDot && (
          <span className="dot-handoff absolute -top-1 -right-1 h-2 w-2 rounded-full bg-blue-400" />
        )}
      </span>
      <span className="hidden flex-1 text-left lg:block">{label}</span>
      {badge !== undefined && badge > 0 && (
        <span
          className={cx(
            "hidden rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold lg:block",
            active ? "bg-limey-400 text-pine-950" : "bg-pine-800 text-pine-200"
          )}
        >
          {badge}
        </span>
      )}
    </button>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const db = useDB();
  const route = useRoute();
  const now = useNow(1000);
  const [simBusy, setSimBusy] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);

  if (!auth) return null;
  const { user, org } = auth;

  const orgConvs = db.conversations.filter((c) => c.orgId === org.id);
  const openConvs = orgConvs.filter((c) => c.status === "OPEN");
  const humanNeeded = db.workflowRuns.filter(
    (r) => r.orgId === org.id && r.status === "WAITING_HUMAN"
  ).length;
  const running = db.workflowRuns.some(
    (r) => r.orgId === org.id && r.status === "RUNNING"
  );
  const notifications = db.notifications.filter((n) => n.orgId === org.id);
  const unread = notifications.filter((n) => !n.read).length;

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
    <div className="flex h-full overflow-hidden">
      {/* ---------- sidebar ---------- */}
      <aside className="relative flex w-16 shrink-0 flex-col overflow-visible bg-pine-950 lg:w-60">
        <div className="flex h-14 items-center gap-2.5 border-b border-pine-800 px-4">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-limey-400 text-pine-950">
            <Icon name="logo" className="h-5 w-5" strokeWidth={2} />
          </span>
          <div className="hidden min-w-0 lg:block">
            <p className="font-display text-[17px] leading-tight font-bold tracking-tight text-white">
              Confirma
            </p>
            <p className="text-[9px] font-semibold tracking-[0.18em] text-pine-400 uppercase">
              AI Order Confirmation
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-4">
          {NAV.map((item) => (
            <SidebarItem
              key={item.page}
              icon={item.icon}
              label={item.label}
              active={
                route.page === item.page ||
                (item.page === "orders" && route.page === "order")
              }
              badge={item.page === "inbox" ? openConvs.length : undefined}
              alertDot={item.page === "inbox" && humanNeeded > 0}
              onClick={() => nav({ page: item.page } as Route)}
            />
          ))}
        </nav>

        <div className="hidden px-4 pb-3 lg:block">
          <div className="flex items-center gap-2 rounded-lg border border-pine-800 bg-pine-900/60 px-3 py-2">
            {running ? (
              <>
                <span className="dot-live h-2 w-2 shrink-0 rounded-full bg-amber-400" />
                <span className="text-xs font-medium text-amber-300">
                  Workflow en cours…
                </span>
              </>
            ) : (
              <>
                <span className="dot-live h-2 w-2 shrink-0 rounded-full bg-moss-400" />
                <span className="text-xs font-medium text-pine-300">
                  Agent IA en ligne
                </span>
              </>
            )}
          </div>
        </div>

        <div className="border-t border-pine-800 p-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-pine-700 font-mono text-[11px] font-semibold text-limey-300">
              {user.name
                .split(" ")
                .map((p) => p[0])
                .slice(0, 2)
                .join("")
                .toUpperCase()}
            </span>
            <div className="hidden min-w-0 flex-1 lg:block">
              <p className="truncate text-xs font-semibold text-pine-100">{org.name}</p>
              <p className="truncate text-[11px] text-pine-400">{user.email}</p>
            </div>
            <button
              onClick={() => api.logout()}
              className="rounded-lg p-1.5 text-pine-400 transition hover:bg-pine-800 hover:text-limey-300"
              title="Se déconnecter"
            >
              <Icon name="logout" className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* ---------- colonne principale ---------- */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line bg-card/85 px-4 backdrop-blur lg:px-6">
          <h1 className="font-display text-lg font-semibold tracking-tight text-ink">
            {PAGE_TITLE[route.page]}
          </h1>
          {humanNeeded > 0 && (
            <button
              onClick={() => nav({ page: "inbox" })}
              className="hidden items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-800 transition hover:bg-blue-100 sm:flex"
            >
              <Icon name="hand" className="h-3.5 w-3.5" />
              {humanNeeded} handoff à traiter
            </button>
          )}
          <div className="ml-auto flex items-center gap-2">
            <Button
              variant="lime"
              icon="plus"
              loading={simBusy}
              onClick={simulate}
            >
              <span className="hidden sm:inline">Simuler une commande</span>
              <span className="sm:hidden">Commande</span>
            </Button>

            <div className="relative">
              <button
                onClick={() => setBellOpen((v) => !v)}
                className={cx(
                  "relative rounded-lg border border-line bg-card p-2 text-inksoft transition hover:bg-pine-50 hover:text-ink",
                  bellOpen && "bg-pine-50 text-ink"
                )}
                aria-label="Notifications"
              >
                <Icon name="bell" className="h-4.5 w-4.5" />
                {unread > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-red-600 px-1 font-mono text-[10px] font-semibold text-white">
                    {unread}
                  </span>
                )}
              </button>
              {bellOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setBellOpen(false)} />
                  <div className="a-pop absolute right-0 z-50 mt-2 w-[min(88vw,360px)] overflow-hidden rounded-xl border border-line bg-card shadow-xl">
                    <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
                      <span className="font-display text-sm font-semibold">
                        Notifications
                      </span>
                      {unread > 0 && (
                        <button
                          onClick={() => api.markAllRead(org.id)}
                          className="text-xs font-medium text-moss-700 hover:underline"
                        >
                          Tout marquer lu
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto">
                      {notifications.length === 0 && (
                        <p className="px-4 py-8 text-center text-sm text-inksoft">
                          Aucune notification pour le moment.
                        </p>
                      )}
                      {notifications.slice(0, 10).map((n) => (
                        <button
                          key={n.id}
                          onClick={() => {
                            setBellOpen(false);
                            if (n.orderId) nav({ page: "order", orderId: n.orderId });
                          }}
                          className={cx(
                            "flex w-full items-start gap-2.5 border-b border-line/60 px-4 py-3 text-left transition hover:bg-pine-50",
                            !n.read && "bg-moss-50/50"
                          )}
                        >
                          <span
                            className={cx(
                              "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
                              n.kind === "CONFIRM" || n.kind === "DELIVERY"
                                ? "bg-moss-100 text-moss-700"
                                : n.kind === "CANCEL"
                                  ? "bg-red-100 text-red-700"
                                  : n.kind === "HANDOFF"
                                    ? "bg-blue-100 text-blue-700"
                                    : "bg-pine-100 text-pine-700"
                            )}
                          >
                            <Icon name={KIND_ICON[n.kind]} className="h-3.5 w-3.5" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-xs leading-snug font-medium text-ink">
                              {n.text}
                            </span>
                            <span className="mt-0.5 block text-[11px] text-inksoft">
                              {ago(n.createdAt, now)}
                            </span>
                          </span>
                          {!n.read && (
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-moss-500" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="bg-dots flex-1 overflow-y-auto">
          <div className="mx-auto max-w-6xl p-4 lg:p-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
