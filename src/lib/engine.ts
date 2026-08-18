/* ------------------------------------------------------------------ */
/* Engine : persistance (localStorage), réactivité, session/JWT,       */
/* fabriques d'entités. Joue le rôle du "backend" dans ce prototype.   */
/* ------------------------------------------------------------------ */

import type {
  Conversation,
  DB,
  Message,
  MessageAuthor,
  MessageMeta,
  NewOrderPayload,
  Order,
  OrderItem,
  Organization,
  User,
  WorkflowRun,
} from "./types";
import { buildSeed } from "./seed";

const DB_KEY = "confirma.db.v1";
const SESSION_KEY = "confirma.session.v1";

function load(): DB | null {
  try {
    const raw = localStorage.getItem(DB_KEY);
    return raw ? (JSON.parse(raw) as DB) : null;
  } catch {
    return null;
  }
}

function emptyDB(): DB {
  return {
    orgs: [],
    users: [],
    orders: [],
    orderItems: [],
    conversations: [],
    messages: [],
    workflowRuns: [],
    aiDecisionLogs: [],
    deliveryRequests: [],
    notifications: [],
    seq: {},
  };
}

const stored = load();
let db: DB = stored ?? emptyDB();

/** Initialise la base (seed de démo au premier lancement). */
export function initDb() {
  if (!stored) {
    db = buildSeed();
    save();
  }
}

export function getDB(): DB {
  return db;
}

export function save() {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    /* stockage plein / indisponible : on continue en mémoire */
  }
}

/* ---------- réactivité (useSyncExternalStore) ---------- */

let revision = 0;
const listeners = new Set<() => void>();

export function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function revisionOf(): number {
  return revision;
}

export function bump() {
  revision++;
  listeners.forEach((l) => l());
}

export function mutate(fn: (d: DB) => void) {
  fn(db);
  save();
  bump();
}

/** Réinitialisation complète (retour au seed de démo). */
export function resetAll() {
  db = buildSeed();
  save();
  setSession(null);
}

/* ---------- helpers ---------- */

export function uid(prefix: string): string {
  return (
    prefix +
    "_" +
    Math.random().toString(36).slice(2, 9) +
    Date.now().toString(36).slice(-4)
  );
}

export function waitMs(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

export function later(ms: number, fn: () => void) {
  setTimeout(fn, ms);
}

export function nextOrderNumber(orgId: string): number {
  const k = orgId + ":order";
  db.seq[k] = (db.seq[k] ?? 1000) + 1;
  return db.seq[k];
}

/* ---------- formatage ---------- */

export function eur(n: number): string {
  return n.toLocaleString("fr-FR") + " €";
}

export function pct(v: number): string {
  return Math.round(v * 100) + " %";
}

export function firstName(full: string): string {
  return full.split(" ")[0] ?? full;
}

export function fmtTime(ts: number): string {
  return new Date(ts).toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function fmtDate(ts: number): string {
  return new Date(ts).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
  });
}

export function fmtDateTime(ts: number): string {
  return fmtDate(ts) + " · " + fmtTime(ts);
}

export function ago(ts: number, now: number): string {
  const s = Math.max(0, Math.floor((now - ts) / 1000));
  if (s < 10) return "à l'instant";
  if (s < 60) return `il y a ${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `il y a ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `il y a ${h} h`;
  const d = Math.floor(h / 24);
  return `il y a ${d} j`;
}

export function duration(start: number, end: number | null): string {
  const s = Math.max(0, Math.round(((end ?? Date.now()) - start) / 1000));
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  return `${m} min ${s % 60} s`;
}

/* ---------- textes des messages (templates IA) ---------- */

export function itemsSummary(items: { name: string; qty: number }[]): string {
  if (items.length === 0) return "votre commande";
  const first = items[0].name;
  return items.length === 1
    ? first
    : `${first} + ${items.length - 1} autre${items.length > 2 ? "s" : ""}`;
}

export function greetingText(
  order: Order,
  orgName: string,
  items: { name: string; qty: number }[]
): string {
  return `Bonjour ${firstName(order.customerName)}, ici l'assistant de ${orgName}. Nous avons bien reçu votre commande #${order.number} (${itemsSummary(
    items
  )}) d'un montant de ${eur(
    order.total
  )}, payable à la livraison. Souhaitez-vous la confirmer ?`;
}

export function confirmText(order: Order): string {
  return `Merci ${firstName(order.customerName)} ! Votre commande #${
    order.number
  } est confirmée. Livraison sous 48 à 72 h — paiement de ${eur(
    order.total
  )} à la réception.`;
}

export function cancelText(order: Order): string {
  return `C'est noté, ${firstName(order.customerName)}. Votre commande #${
    order.number
  } a été annulée sans frais. À bientôt !`;
}

export function clarifyText(order: Order): string {
  return `Je n'ai pas bien compris votre réponse. Pouvez-vous me dire explicitement si vous confirmez la commande #${order.number} (oui / non) ?`;
}

/* ---------- session (JWT simulé, hash du mot de passe) ---------- */

export function hashPw(pw: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < pw.length; i++) {
    h ^= pw.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return "h" + h.toString(16) + "_" + pw.length;
}

export function makeToken(userId: string, orgId: string): string {
  const payload = JSON.stringify({
    sub: userId,
    org: orgId,
    exp: Date.now() + 7 * 864e5,
  });
  return btoa(payload) + "." + hashPw(payload);
}

let sessionToken: string | null = sessionStorage.getItem(SESSION_KEY);

export function setSession(tok: string | null) {
  sessionToken = tok;
  if (tok) sessionStorage.setItem(SESSION_KEY, tok);
  else sessionStorage.removeItem(SESSION_KEY);
  bump();
}

export function getSession(): { userId: string; orgId: string } | null {
  if (!sessionToken) return null;
  try {
    const [p, sig] = sessionToken.split(".");
    const json = atob(p);
    if (hashPw(json) !== sig) return null;
    const payload = JSON.parse(json) as {
      sub: string;
      org: string;
      exp: number;
    };
    if (payload.exp < Date.now()) return null;
    return { userId: payload.sub, orgId: payload.org };
  } catch {
    return null;
  }
}

export function currentUser(): { user: User; org: Organization } | null {
  const s = getSession();
  if (!s) return null;
  const user = db.users.find((u) => u.id === s.userId);
  if (!user) return null;
  const org = db.orgs.find((o) => o.id === user.orgId);
  if (!org) return null;
  return { user, org };
}

/* ---------- fabriques d'entités ---------- */

export function mkMsg(
  d: DB,
  conversationId: string,
  orgId: string,
  author: MessageAuthor,
  text: string,
  meta: MessageMeta | null = null,
  at: number = Date.now()
): Message {
  const m: Message = {
    id: uid("msg"),
    conversationId,
    orgId,
    author,
    text,
    meta,
    createdAt: at,
  };
  d.messages.push(m);
  return m;
}

/**
 * Ingère une commande reçue du connecteur e-commerce :
 * Order + OrderItems + Conversation + WorkflowRun (tout isolé par orgId).
 */
export function ingestOrder(
  d: DB,
  orgId: string,
  p: NewOrderPayload,
  at: number = Date.now()
): { order: Order; conversation: Conversation; run: WorkflowRun } {
  const order: Order = {
    id: uid("ord"),
    number: nextOrderNumber(orgId),
    orgId,
    customerName: p.customerName,
    customerPhone: p.customerPhone,
    customerAddress: p.customerAddress,
    city: p.city,
    total: p.items.reduce((s, i) => s + i.price * i.qty, 0),
    paymentMethod: "COD",
    status: "PENDING_CONFIRMATION",
    source: p.source,
    createdAt: at,
    resolvedAt: null,
  };
  d.orders.unshift(order);

  const items: OrderItem[] = p.items.map((i) => ({
    id: uid("itm"),
    orderId: order.id,
    orgId,
    name: i.name,
    qty: i.qty,
    price: i.price,
  }));
  d.orderItems.push(...items);

  const conversation: Conversation = {
    id: uid("cnv"),
    orderId: order.id,
    orgId,
    channel: "WHATSAPP_MOCK",
    mode: "AI",
    status: "OPEN",
    createdAt: at,
    updatedAt: at,
  };
  d.conversations.unshift(conversation);

  const run: WorkflowRun = {
    id: uid("run"),
    orderId: order.id,
    orgId,
    engine: "fixed-confirmation-v1",
    status: "RUNNING",
    currentStep: "order_created",
    path: null,
    startedAt: at,
    finishedAt: null,
    steps: [{ key: "order_created", label: "Commande créée", at }],
  };
  d.workflowRuns.unshift(run);

  return { order, conversation, run };
}

/* ---------- état éphémère (indicateur "IA écrit…") ---------- */

let typingConvId: string | null = null;

export function setTyping(convId: string | null) {
  if (typingConvId === convId) return;
  typingConvId = convId;
  bump();
}

export function getTyping(): string | null {
  return typingConvId;
}
