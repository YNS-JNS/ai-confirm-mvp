/* État global : base de données réactive, session, routeur, horloge. */

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  currentUser,
  getDB,
  initDb,
  revisionOf,
  subscribe,
} from "./lib/engine";
import { recoverTimers } from "./lib/services";
import type { DB, Organization, User } from "./lib/types";

initDb();
recoverTimers();

export function useDB(): DB {
  useSyncExternalStore(subscribe, revisionOf);
  return getDB();
}

export function useAuth(): { user: User; org: Organization } | null {
  useDB();
  return currentUser();
}

/* ---------- routeur interne ---------- */

export type Route =
  | { page: "dashboard" }
  | { page: "orders" }
  | { page: "order"; orderId: string }
  | { page: "inbox"; orderId?: string }
  | { page: "workflows" }
  | { page: "settings" };

function makeStore<T>(initial: T) {
  let value = initial;
  const ls = new Set<() => void>();
  const use = () =>
    useSyncExternalStore(
      (fn) => {
        ls.add(fn);
        return () => {
          ls.delete(fn);
        };
      },
      () => value
    );
  const set = (v: T) => {
    value = v;
    ls.forEach((f) => f());
  };
  return [use, set] as const;
}

const [useRouteStore, navStore] = makeStore<Route>({ page: "dashboard" });

export function useRoute(): Route {
  return useRouteStore();
}

export function nav(r: Route) {
  navStore(r);
}

/* ---------- horloge (temps relatifs vivants) ---------- */

export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}
