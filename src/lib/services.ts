/* ------------------------------------------------------------------ */
/* Couche services — miroir des modules NestJS cibles :                */
/*   auth · organizations · orders · conversations · ai ·              */
/*   workflows · carriers · analytics (notifications internes)         */
/* Chaque service est isolé et remplacable par son équivalent serveur. */
/* ------------------------------------------------------------------ */

import {
  cancelText,
  clarifyText,
  confirmText,
  currentUser,
  eur,
  firstName,
  getDB,
  greetingText,
  hashPw,
  ingestOrder,
  later,
  makeToken,
  mkMsg,
  mutate,
  pct,
  resetAll,
  setSession,
  setTyping,
  uid,
  waitMs,
} from "./engine";
import type {
  AIDecision,
  AppNotification,
  Conversation,
  DB,
  DeliveryRequest,
  NewOrderPayload,
  NotificationKind,
  Order,
  Organization,
  RunPath,
  User,
  WorkflowRun,
} from "./types";
import { toast } from "../components/ui";

/* ================= AIService ================= */

const CONFIRM_RE: RegExp[] = [
  /\boui\b/,
  /je confirme/,
  /\bconfirme/,
  /d accord/,
  /\bdac\b/,
  /\bok\b/,
  /\byes\b/,
  /bien sur/,
  /parfait/,
  /vas y/,
  /je prends/,
  /je le prends/,
  /\btop\b/,
  /avec plaisir/,
  /ca marche/,
  /c est bon/,
  /je valide/,
];

const CANCEL_RE: RegExp[] = [
  /\bnon\b/,
  /annul/,
  /ne veux plus/,
  /veux plus/,
  /pas interesse/,
  /interesse pas/,
  /\brefuse/,
  /jamais/,
  /pas besoin/,
  /trop tard/,
  /pas la peine/,
  /changer d avis/,
  /je ne veux pas/,
  /veux pas/,
  /\bcancel\b/,
];

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[!?.,;:'"()]/g, " ");
}

export const AIService = {
  /**
   * Analyse la réponse du client et retourne une décision structurée :
   * { decision: CONFIRM | CANCEL | CLARIFY | HANDOFF, confidence, message }
   * MVP : règles lexicales — remplacable par un LLM derrière le même contrat.
   */
  analyze(order: Order, conversation: Conversation, input: string): AIDecision {
    const d = getDB();
    const t = normalize(input);
    const cHits = CONFIRM_RE.filter((r) => r.test(t));
    const kHits = CANCEL_RE.filter((r) => r.test(t));
    const org = d.orgs.find((o) => o.id === order.orgId);
    const threshold = org?.settings.aiThreshold ?? 0.7;
    const clarifications = d.messages.filter(
      (m) =>
        m.conversationId === conversation.id &&
        m.author === "AI" &&
        m.meta?.decision === "CLARIFY"
    ).length;

    let decision: AIDecision["decision"];
    let confidence: number;
    let reasoning: string;

    if (cHits.length > 0 && kHits.length === 0) {
      decision = "CONFIRM";
      confidence = Math.min(0.98, 0.74 + 0.08 * cHits.length);
      reasoning = `Signaux de confirmation détectés (${cHits.length})`;
    } else if (kHits.length > 0 && cHits.length === 0) {
      decision = "CANCEL";
      confidence = Math.min(0.97, 0.72 + 0.09 * kHits.length);
      reasoning = `Signaux d'annulation détectés (${kHits.length})`;
    } else if (cHits.length > 0 && kHits.length > 0) {
      decision = "HANDOFF";
      confidence = 0.42;
      reasoning =
        "Signaux contradictoires — confirmation et annulation détectées simultanément";
    } else if (clarifications === 0) {
      decision = "CLARIFY";
      confidence = 0.24;
      reasoning = "Aucun signal clair — demande de clarification";
    } else {
      decision = "HANDOFF";
      confidence = 0.31;
      reasoning =
        "Réponse toujours ambiguë après clarification — escalade humaine";
    }

    if (
      (decision === "CONFIRM" || decision === "CANCEL") &&
      confidence < threshold
    ) {
      reasoning += ` · confiance ${pct(confidence)} < seuil ${pct(
        threshold
      )} → escalade humaine`;
      decision = "HANDOFF";
    }

    const message =
      decision === "CONFIRM"
        ? confirmText(order)
        : decision === "CANCEL"
          ? cancelText(order)
          : decision === "CLARIFY"
            ? clarifyText(order)
            : `Je préfère passer la main à un agent humain pour votre commande #${order.number}. Un instant…`;

    return {
      decision,
      confidence: Math.round(confidence * 100) / 100,
      message,
      reasoning,
      scores: { confirm: cHits.length, cancel: kHits.length },
    };
  },
};

/* ================= WorkflowEngine ================= */

export const STEP_LABEL: Record<string, string> = {
  order_created: "Commande créée",
  send_confirmation: "Message de confirmation",
  wait_response: "Attente réponse client",
  ai_analysis: "Analyse IA",
  gateway: "Passerelle de décision",
  confirmed: "Commande confirmée",
  cancelled: "Commande annulée",
  human_review: "Revue agent humain",
};

export interface WorkflowEngineDef {
  id: string;
  label: string;
  description: string;
  markStep(run: WorkflowRun, key: string): void;
  complete(run: WorkflowRun, path: RunPath): void;
  toHuman(run: WorkflowRun): void;
}

/**
 * Workflow FIXE du MVP (codé en dur, conforme au PRD) :
 *   Order created → Send confirmation → Wait response → AI analysis → Gateway
 * Cette implémentation respecte `WorkflowEngineDef` : elle pourra être
 * remplacée par un vrai moteur configurable (BPMN) sans toucher au reste.
 */
export const FixedConfirmationEngine: WorkflowEngineDef = {
  id: "fixed-confirmation-v1",
  label: "FixedConfirmationEngine v1",
  description:
    "Workflow fixe : commande → message de confirmation → attente → analyse IA → passerelle confirm/cancel.",
  markStep(run, key) {
    const last = run.steps[run.steps.length - 1];
    if (!last || last.key !== key) {
      run.steps.push({ key, label: STEP_LABEL[key] ?? key, at: Date.now() });
    }
    run.currentStep = key;
  },
  complete(run, path) {
    const now = Date.now();
    const keys = run.steps.map((s) => s.key);
    if (!keys.includes("gateway"))
      run.steps.push({ key: "gateway", label: STEP_LABEL.gateway, at: now });
    const terminal = path === "CONFIRM" ? "confirmed" : "cancelled";
    run.steps.push({ key: terminal, label: STEP_LABEL[terminal], at: now });
    run.currentStep = terminal;
    run.path = path;
    run.status = "COMPLETED";
    run.finishedAt = now;
  },
  toHuman(run) {
    run.steps.push({
      key: "human_review",
      label: STEP_LABEL.human_review,
      at: Date.now(),
    });
    run.currentStep = "human_review";
    run.status = "WAITING_HUMAN";
  },
};

/** Point d'injection unique — remplacer par le moteur BPMN plus tard. */
export const workflowEngine: WorkflowEngineDef = FixedConfirmationEngine;

/* ================= CarrierService ================= */

export class CarrierRuleError extends Error {}

export const CarrierService = {
  label: "MockCarrier",
  /**
   * INVARIANT PRD : il est techniquement impossible de créer une
   * DeliveryRequest pour une commande qui n'est pas CONFIRMED.
   */
  createDeliveryRequest(order: Order): DeliveryRequest {
    if (order.status !== "CONFIRMED") {
      throw new CarrierRuleError(
        `Règle métier violée : DeliveryRequest impossible pour la commande #${order.number} (statut ${order.status}, attendu CONFIRMED).`
      );
    }
    return {
      id: uid("dlv"),
      orderId: order.id,
      orgId: order.orgId,
      carrier: "MOCK_CARRIER",
      tracking: "MC-" + Math.random().toString(36).slice(2, 8).toUpperCase(),
      status: "CREATED",
      address: order.customerAddress + ", " + order.city,
      eta: Date.now() + 3 * 864e5,
      createdAt: Date.now(),
    };
  },
};

/* ================= EcommerceConnector ================= */

export interface EcommerceConnector {
  id: string;
  label: string;
  /** Crée une commande côté boutique et la retourne au format standard. */
  createOrder(orgId: string): Promise<NewOrderPayload>;
}

const CATALOG: { name: string; price: number }[] = [
  { name: "Casque Bluetooth Aura ANC", price: 89 },
  { name: "Sneakers Urban White — 42", price: 79 },
  { name: "Montre connectée Pulse S2", price: 129 },
  { name: "Sac à dos Voyage 25 L", price: 64 },
  { name: "Enceinte nomade Boom Go", price: 49 },
  { name: "Lampe LED Nomade", price: 27 },
  { name: "Chargeur sans fil 15 W", price: 19 },
  { name: "Coque de protection renforcée", price: 12 },
  { name: "Gourde isotherme 750 ml", price: 22 },
  { name: "Clavier mécanique K68", price: 74 },
];

const FIRST = ["Lina", "Omar", "Emma", "Rachid", "Chloé", "Yassine", "Manon", "Ibrahim", "Sarah", "Lucas", "Inès", "Nathan"];
const LAST = ["Moreau", "Haddad", "Petit", "El Idrissi", "Roux", "Bouazza", "Garnier", "Ait Ali", "Fontaine", "Marchand", "Kaddouri", "Blanc"];
const CITIES = ["Paris", "Lyon", "Marseille", "Toulouse", "Lille", "Nantes", "Bordeaux", "Casablanca", "Rabat", "Marrakech"];
const STREETS = ["rue des Lilas", "avenue Jean Jaurès", "boulevard Voltaire", "rue Pasteur", "avenue des Roses", "rue du Commerce", "boulevard Zerktouni", "rue Al Bakri"];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

class MockShopConnector implements EcommerceConnector {
  id = "mock-shop";
  label = "MockShop (démo)";
  async createOrder(_orgId: string): Promise<NewOrderPayload> {
    await waitMs(300 + Math.random() * 400);
    const count = 1 + Math.floor(Math.random() * 3);
    const pool = [...CATALOG].sort(() => Math.random() - 0.5).slice(0, count);
    return {
      source: "MOCK_SHOP",
      customerName: pick(FIRST) + " " + pick(LAST),
      customerPhone:
        "+33 " + pick(["6", "7"]) + " " +
        String(Math.floor(10 + Math.random() * 89)) + " " +
        String(Math.floor(10 + Math.random() * 89)) + " " +
        String(Math.floor(10 + Math.random() * 89)) + " " +
        String(Math.floor(10 + Math.random() * 89)),
      customerAddress: Math.floor(1 + Math.random() * 90) + " " + pick(STREETS),
      city: pick(CITIES),
      items: pool.map((p) => ({
        name: p.name,
        qty: 1 + Math.floor(Math.random() * 2),
        price: p.price,
      })),
    };
  }
}

/** Connecteur actif — implémenter `EcommerceConnector` pour brancher Shopify. */
export const activeConnector: EcommerceConnector = new MockShopConnector();

/* ================= Notifications internes ================= */

const TOAST_KIND: Record<NotificationKind, "ok" | "err" | "info"> = {
  ORDER: "info",
  CONFIRM: "ok",
  CANCEL: "err",
  HANDOFF: "info",
  DELIVERY: "ok",
  INFO: "info",
};

function pushNotification(
  d: DB,
  orgId: string,
  kind: NotificationKind,
  text: string,
  orderId: string | null
) {
  const n: AppNotification = {
    id: uid("ntf"),
    orgId,
    kind,
    text,
    orderId,
    read: false,
    createdAt: Date.now(),
  };
  d.notifications.unshift(n);
  toast(text, TOAST_KIND[kind]);
}

/* ================= Orchestration (API) ================= */

function convOf(d: DB, orderId: string): Conversation | undefined {
  return d.conversations.find((c) => c.orderId === orderId);
}
function orderOf(d: DB, orderId: string): Order | undefined {
  return d.orders.find((o) => o.id === orderId);
}
function runOf(d: DB, orderId: string): WorkflowRun | undefined {
  return d.workflowRuns.find(
    (r) => r.orderId === orderId && r.status !== "COMPLETED"
  );
}

function scheduleGreeting(orderId: string, typingAt = 800, msgAt = 2200) {
  later(typingAt, () => {
    const d = getDB();
    const conv = convOf(d, orderId);
    const order = orderOf(d, orderId);
    if (
      conv &&
      order &&
      conv.status === "OPEN" &&
      order.status === "PENDING_CONFIRMATION" &&
      d.messages.filter((m) => m.conversationId === conv.id).length === 0
    ) {
      setTyping(conv.id);
    }
  });
  later(msgAt, () => {
    setTyping(null);
    mutate((d) => {
      const order = orderOf(d, orderId);
      const conv = convOf(d, orderId);
      if (
        !order ||
        !conv ||
        order.status !== "PENDING_CONFIRMATION" ||
        d.messages.some((m) => m.conversationId === conv.id)
      )
        return;
      const org = d.orgs.find((o) => o.id === order.orgId);
      const items = d.orderItems.filter((i) => i.orderId === order.id);
      mkMsg(d, conv.id, order.orgId, "AI", greetingText(order, org?.name ?? "notre boutique", items));
      conv.updatedAt = Date.now();
      const run = runOf(d, orderId);
      if (run) {
        workflowEngine.markStep(run, "send_confirmation");
        workflowEngine.markStep(run, "wait_response");
      }
    });
  });
}

/** Applique la décision de l'IA (ou d'un agent) et déclenche la suite. */
function finalize(
  d: DB,
  order: Order,
  conv: Conversation,
  run: WorkflowRun | undefined,
  path: RunPath,
  message: string,
  author: "AI" | "HUMAN",
  meta: { decision?: AIDecision["decision"]; confidence?: number } | null
) {
  if (order.status !== "PENDING_CONFIRMATION") return; // statuts terminaux verrouillés
  order.status = path === "CONFIRM" ? "CONFIRMED" : "CANCELLED";
  order.resolvedAt = Date.now();
  conv.status = "CLOSED";
  conv.mode = author === "HUMAN" ? "HUMAN" : conv.mode;
  conv.updatedAt = Date.now();
  mkMsg(d, conv.id, order.orgId, author, message, meta);
  if (run) workflowEngine.complete(run, path);

  if (path === "CONFIRM") {
    const dr = CarrierService.createDeliveryRequest(order); // garde-fou PRD
    d.deliveryRequests.unshift(dr);
    mkMsg(
      d,
      conv.id,
      order.orgId,
      "SYSTEM",
      `Livraison créée via MockCarrier — suivi ${dr.tracking}, livraison estimée sous 72 h.`
    );
    pushNotification(d, order.orgId, "CONFIRM", `Commande #${order.number} confirmée (${eur(order.total)})`, order.id);
    pushNotification(d, order.orgId, "DELIVERY", `DeliveryRequest ${dr.tracking} créée pour #${order.number}`, order.id);
  } else {
    pushNotification(d, order.orgId, "CANCEL", `Commande #${order.number} annulée — aucune livraison créée`, order.id);
  }
}

function resolveWithAI(orderId: string, input: string) {
  const d0 = getDB();
  const order0 = orderOf(d0, orderId);
  const conv0 = convOf(d0, orderId);
  if (
    !order0 ||
    !conv0 ||
    order0.status !== "PENDING_CONFIRMATION" ||
    conv0.mode !== "AI"
  ) {
    setTyping(null);
    return;
  }
  const decision = AIService.analyze(order0, conv0, input);
  setTyping(null);

  mutate((d) => {
    const order = orderOf(d, orderId);
    const conv = convOf(d, orderId);
    if (!order || !conv || order.status !== "PENDING_CONFIRMATION") return;
    const run = runOf(d, orderId);

    d.aiDecisionLogs.unshift({
      id: uid("aid"),
      orderId,
      conversationId: conv.id,
      orgId: order.orgId,
      input,
      decision: decision.decision,
      confidence: decision.confidence,
      reasoning: decision.reasoning,
      scores: decision.scores,
      createdAt: Date.now(),
    });
    if (run) workflowEngine.markStep(run, "ai_analysis");

    switch (decision.decision) {
      case "CONFIRM":
        finalize(d, order, conv, run, "CONFIRM", decision.message, "AI", {
          decision: "CONFIRM",
          confidence: decision.confidence,
        });
        break;
      case "CANCEL":
        finalize(d, order, conv, run, "CANCEL", decision.message, "AI", {
          decision: "CANCEL",
          confidence: decision.confidence,
        });
        break;
      case "CLARIFY":
        mkMsg(d, conv.id, order.orgId, "AI", decision.message, {
          decision: "CLARIFY",
          confidence: decision.confidence,
        });
        conv.updatedAt = Date.now();
        if (run) run.currentStep = "wait_response";
        break;
      case "HANDOFF":
        conv.mode = "HUMAN";
        conv.updatedAt = Date.now();
        mkMsg(d, conv.id, order.orgId, "AI", decision.message, {
          decision: "HANDOFF",
          confidence: decision.confidence,
        });
        mkMsg(
          d,
          conv.id,
          order.orgId,
          "SYSTEM",
          `Confiance insuffisante (${pct(decision.confidence)}) — conversation transférée à un agent humain.`
        );
        if (run) workflowEngine.toHuman(run);
        pushNotification(d, order.orgId, "HANDOFF", `Handoff — commande #${order.number} transférée à un agent`, order.id);
        break;
    }
  });
}

/* ================= API publique ================= */

export const api = {
  /* ----- auth ----- */
  async register(input: {
    name: string;
    email: string;
    password: string;
    company: string;
  }): Promise<void> {
    await waitMs(650);
    const d = getDB();
    const email = input.email.trim().toLowerCase();
    if (!email || !input.password) throw new Error("Email et mot de passe requis.");
    if (input.password.length < 6)
      throw new Error("Le mot de passe doit faire au moins 6 caractères.");
    if (d.users.some((u) => u.email === email))
      throw new Error("Un compte existe déjà avec cet email.");
    const org: Organization = {
      id: uid("org"),
      name: input.company.trim() || input.name.trim() + " — Organisation",
      createdAt: Date.now(),
      settings: { aiThreshold: 0.7 },
    };
    const user: User = {
      id: uid("usr"),
      orgId: org.id,
      name: input.name.trim() || email.split("@")[0],
      email,
      passwordHash: hashPw(input.password),
      createdAt: Date.now(),
    };
    mutate((dd) => {
      dd.orgs.push(org);
      dd.users.push(user);
    });
    setSession(makeToken(user.id, org.id));
    toast(`Organisation « ${org.name} » créée — bienvenue sur Confirma`, "ok");
  },

  async login(email: string, password: string): Promise<void> {
    await waitMs(500);
    const d = getDB();
    const user = d.users.find(
      (u) => u.email === email.trim().toLowerCase()
    );
    if (!user || user.passwordHash !== hashPw(password))
      throw new Error("Email ou mot de passe invalide.");
    setSession(makeToken(user.id, user.orgId));
    toast(`Bonjour ${firstName(user.name)}`, "ok");
  },

  logout() {
    setSession(null);
  },

  /* ----- orders / workflow ----- */

  /** Simule une nouvelle commande via le connecteur et démarre le workflow. */
  async simulateOrder(): Promise<string> {
    const cur = currentUser();
    if (!cur) throw new Error("Session expirée.");
    await waitMs(400 + Math.random() * 350);
    const payload = await activeConnector.createOrder(cur.org.id);
    let orderId = "";
    let orderNumber = 0;
    mutate((d) => {
      const { order } = ingestOrder(d, cur.org.id, payload);
      orderId = order.id;
      orderNumber = order.number;
      pushNotification(d, cur.org.id, "ORDER", `Nouvelle commande #${order.number} reçue via MockShop (${eur(order.total)})`, order.id);
    });
    scheduleGreeting(orderId);
    toast(`Commande #${orderNumber} créée — workflow démarré`, "ok");
    return orderId;
  },

  /** Le client répond (simulation depuis l'interface). */
  async customerReply(orderId: string, text: string): Promise<void> {
    const body = text.trim();
    if (!body) return;
    mutate((d) => {
      const conv = convOf(d, orderId);
      const order = orderOf(d, orderId);
      if (!conv || !order || order.status !== "PENDING_CONFIRMATION") return;
      mkMsg(d, conv.id, order.orgId, "CUSTOMER", body);
      conv.updatedAt = Date.now();
    });
    later(600, () => {
      const d = getDB();
      const conv = convOf(d, orderId);
      const order = orderOf(d, orderId);
      if (conv && order && conv.mode === "AI" && order.status === "PENDING_CONFIRMATION")
        setTyping(conv.id);
    });
    later(2000, () => resolveWithAI(orderId, body));
  },

  /* ----- human handoff ----- */

  humanTakeover(orderId: string): void {
    mutate((d) => {
      const conv = convOf(d, orderId);
      const order = orderOf(d, orderId);
      if (!conv || !order || conv.mode === "HUMAN") return;
      const cur = currentUser();
      conv.mode = "HUMAN";
      conv.updatedAt = Date.now();
      mkMsg(d, conv.id, order.orgId, "SYSTEM", `${cur?.user.name ?? "Un agent"} a pris la conversation.`);
      const run = runOf(d, orderId);
      if (run && run.status === "RUNNING") workflowEngine.toHuman(run);
    });
    toast("Conversation prise en main — l'IA est en pause", "info");
  },

  async humanReply(orderId: string, text: string): Promise<void> {
    const body = text.trim();
    if (!body) return;
    await waitMs(250);
    mutate((d) => {
      const conv = convOf(d, orderId);
      const order = orderOf(d, orderId);
      if (!conv || !order || order.status !== "PENDING_CONFIRMATION") return;
      mkMsg(d, conv.id, order.orgId, "HUMAN", body);
      conv.updatedAt = Date.now();
    });
  },

  /** L'agent humain clôture : CONFIRMED ou CANCELLED (mêmes règles que l'IA). */
  async humanResolve(orderId: string, path: RunPath): Promise<void> {
    await waitMs(400);
    const d0 = getDB();
    const order0 = orderOf(d0, orderId);
    if (!order0) return;
    if (order0.status !== "PENDING_CONFIRMATION")
      throw new Error("Cette commande est déjà clôturée.");
    mutate((d) => {
      const order = orderOf(d, orderId);
      const conv = convOf(d, orderId);
      if (!order || !conv) return;
      const run = runOf(d, orderId);
      const cur = currentUser();
      const message =
        path === "CONFIRM"
          ? `Votre commande #${order.number} est confirmée par notre équipe (${eur(order.total)} à la livraison). Merci ${firstName(order.customerName)} !`
          : `Votre commande #${order.number} a bien été annulée par notre équipe. À bientôt ${firstName(order.customerName)} !`;
      finalize(d, order, conv, run, path, message, "HUMAN", null);
      void cur;
    });
  },

  /* ----- notifications ----- */

  markAllRead(orgId: string): void {
    mutate((d) => {
      d.notifications.forEach((n) => {
        if (n.orgId === orgId) n.read = true;
      });
    });
  },

  /* ----- organization / settings ----- */

  updateOrgName(orgId: string, name: string): void {
    mutate((d) => {
      const org = d.orgs.find((o) => o.id === orgId);
      if (org) org.name = name.trim() || org.name;
    });
    toast("Organisation mise à jour", "ok");
  },

  setAiThreshold(orgId: string, value: number): void {
    mutate((d) => {
      const org = d.orgs.find((o) => o.id === orgId);
      if (org) org.settings.aiThreshold = value;
    });
  },

  /* ----- démo ----- */

  resetDemo(): void {
    resetAll();
    toast("Données réinitialisées — compte démo recréé", "info");
  },
};

/** Reprend les workflows interrompus par un rechargement de page. */
export function recoverTimers() {
  const cur = currentUser();
  if (!cur) return;
  const d = getDB();
  for (const order of d.orders) {
    if (order.orgId !== cur.org.id || order.status !== "PENDING_CONFIRMATION")
      continue;
    const conv = convOf(d, order.id);
    if (!conv || conv.status !== "OPEN") continue;
    const msgs = d.messages.filter((m) => m.conversationId === conv.id);
    if (msgs.length === 0) {
      scheduleGreeting(order.id, 700, 2000);
    } else {
      const last = msgs[msgs.length - 1];
      if (last.author === "CUSTOMER" && conv.mode === "AI") {
        const convId = conv.id;
        const input = last.text;
        later(900, () => setTyping(convId));
        later(2200, () => resolveWithAI(order.id, input));
      }
    }
  }
}
