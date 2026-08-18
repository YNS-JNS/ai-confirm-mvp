/* ------------------------------------------------------------------ */
/* Seed de démonstration : org "Boutique Nora" + compte démo +         */
/* historique réaliste (confirmées, annulée, en attente, handoff).     */
/* ------------------------------------------------------------------ */

import {
  cancelText,
  clarifyText,
  confirmText,
  greetingText,
  hashPw,
  ingestOrder,
  mkMsg,
} from "./engine";
import type { DB, NewOrderPayload, Order } from "./types";

const DEMO_ORG = "org_demo";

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

type Outcome = "CONFIRMED" | "CANCELLED" | "PENDING" | "HANDOFF";

interface Cfg {
  customer: [string, string, string, string]; // name, phone, address, city
  items: [string, number, number][]; // name, qty, price
  agoMin: number;
  outcome: Outcome;
  replies?: string[];
}

const ORG_NAME = "Boutique Nora";

export function buildSeed(): DB {
  const d = emptyDB();
  const now = Date.now();

  d.orgs.push({
    id: DEMO_ORG,
    name: ORG_NAME,
    createdAt: now - 12 * 864e5,
    settings: { aiThreshold: 0.7 },
  });
  d.users.push({
    id: "usr_demo",
    orgId: DEMO_ORG,
    name: "Nadia El Amrani",
    email: "demo@confirma.app",
    passwordHash: hashPw("demo1234"),
    createdAt: now - 12 * 864e5,
  });
  d.seq[DEMO_ORG + ":order"] = 1039;

  const configs: Cfg[] = [
    {
      customer: [
        "Sophie Martin",
        "+33 6 52 14 88 90",
        "12 rue des Lilas",
        "Lyon",
      ],
      items: [["Sneakers Urban White — 42", 1, 79]],
      agoMin: 26,
      outcome: "PENDING",
    },
    {
      customer: [
        "Hugo Lefèvre",
        "+33 7 81 20 45 67",
        "8 avenue Berthelot",
        "Grenoble",
      ],
      items: [["Montre connectée Pulse S2", 1, 129]],
      agoMin: 74,
      outcome: "HANDOFF",
      replies: [
        "Je sais pas trop, c'est lequel déjà ?",
        "Ça dépend du prix en fait, peut-être",
      ],
    },
    {
      customer: [
        "Mehdi Tazi",
        "+33 6 77 02 31 45",
        "25 boulevard Gambetta",
        "Toulouse",
      ],
      items: [
        ["Casque Bluetooth Aura ANC", 1, 89],
        ["Coque de protection", 1, 12],
      ],
      agoMin: 190,
      outcome: "CONFIRMED",
      replies: ["ok je prends"],
    },
    {
      customer: [
        "Karim Benali",
        "+33 6 40 88 12 76",
        "3 rue Pasteur",
        "Marseille",
      ],
      items: [["Enceinte nomade Boom Go", 1, 49]],
      agoMin: 470,
      outcome: "CANCELLED",
      replies: ["Non, je ne veux plus"],
    },
    {
      customer: [
        "Yasmine Alaoui",
        "+33 7 61 45 90 23",
        "17 rue de la République",
        "Paris",
      ],
      items: [["Sac à dos Voyage 25 L", 1, 64]],
      agoMin: 1560,
      outcome: "CONFIRMED",
      replies: ["Oui je confirme"],
    },
    {
      customer: [
        "Claire Dubois",
        "+33 6 15 73 40 08",
        "44 rue Nationale",
        "Nantes",
      ],
      items: [
        ["Lampe LED Nomade", 2, 27],
        ["Chargeur sans fil 15 W", 1, 19],
      ],
      agoMin: 2900,
      outcome: "CONFIRMED",
      replies: ["Oui bien sûr, merci"],
    },
  ];

  for (const cfg of configs) {
    const at = now - cfg.agoMin * 60000;
    const payload: NewOrderPayload = {
      source: "MOCK_SHOP",
      customerName: cfg.customer[0],
      customerPhone: cfg.customer[1],
      customerAddress: cfg.customer[2],
      city: cfg.customer[3],
      items: cfg.items.map(([name, qty, price]) => ({ name, qty, price })),
    };
    const { order, conversation, run } = ingestOrder(d, DEMO_ORG, payload, at);
    script(d, order, cfg, at);
    void conversation;
    void run;
  }

  // Notifications d'historique (toutes lues)
  const seeds: [string, "CONFIRM" | "CANCEL" | "HANDOFF" | "ORDER", number][] =
    [
      ["Commande #1044 transférée à un agent humain", "HANDOFF", 70],
      ["Commande #1043 confirmée (101 €)", "CONFIRM", 185],
      ["Commande #1042 annulée", "CANCEL", 465],
      ["Commande #1041 confirmée (64 €)", "CONFIRM", 1555],
    ];
  for (const [text, kind, minAgo] of seeds) {
    d.notifications.push({
      id: "ntf_seed_" + minAgo,
      orgId: DEMO_ORG,
      kind,
      text,
      orderId: null,
      read: true,
      createdAt: now - minAgo * 60000,
    });
  }

  return d;
}

function script(d: DB, order: Order, cfg: Cfg, at: number) {
  const conv = d.conversations.find((c) => c.orderId === order.id)!;
  const run = d.workflowRuns.find((r) => r.orderId === order.id)!;
  const min = 60000;

  // 1. Message de confirmation envoyé par l'IA
  mkMsg(
    d,
    conv.id,
    order.orgId,
    "AI",
    greetingText(
      order,
      ORG_NAME,
      cfg.items.map(([name, qty]) => ({ name, qty }))
    ),
    null,
    at + 1 * min
  );
  run.steps.push({ key: "send_confirmation", label: "Message de confirmation", at: at + 1 * min });
  run.steps.push({ key: "wait_response", label: "Attente réponse client", at: at + 1 * min });
  run.currentStep = "wait_response";
  conv.updatedAt = at + 1 * min;

  if (cfg.outcome === "PENDING") return;

  const replies = cfg.replies ?? [];

  if (cfg.outcome === "HANDOFF") {
    // Premier message ambigu → clarification
    mkMsg(d, conv.id, order.orgId, "CUSTOMER", replies[0], null, at + 5 * min);
    mkMsg(d, conv.id, order.orgId, "AI", clarifyText(order), { decision: "CLARIFY", confidence: 0.24 }, at + 6 * min);
    d.aiDecisionLogs.unshift({
      id: "aid_seed_" + order.id + "_1",
      orderId: order.id,
      conversationId: conv.id,
      orgId: order.orgId,
      input: replies[0],
      decision: "CLARIFY",
      confidence: 0.24,
      reasoning: "Aucun signal clair — demande de clarification",
      scores: { confirm: 0, cancel: 0 },
      createdAt: at + 6 * min,
    });
    run.steps.push({ key: "ai_analysis", label: "Analyse IA", at: at + 6 * min });
    run.currentStep = "wait_response";
    conv.updatedAt = at + 6 * min;

    // Deuxième message ambigu → handoff
    mkMsg(d, conv.id, order.orgId, "CUSTOMER", replies[1], null, at + 14 * min);
    mkMsg(
      d,
      conv.id,
      order.orgId,
      "AI",
      `Je préfère passer la main à un agent humain pour votre commande #${order.number}. Un instant…`,
      { decision: "HANDOFF", confidence: 0.42 },
      at + 15 * min
    );
    mkMsg(
      d,
      conv.id,
      order.orgId,
      "SYSTEM",
      "Confiance insuffisante (42 %) — conversation transférée à un agent humain.",
      null,
      at + 15 * min
    );
    d.aiDecisionLogs.unshift({
      id: "aid_seed_" + order.id + "_2",
      orderId: order.id,
      conversationId: conv.id,
      orgId: order.orgId,
      input: replies[1],
      decision: "HANDOFF",
      confidence: 0.42,
      reasoning: "Réponse toujours ambiguë après clarification — escalade humaine",
      scores: { confirm: 0, cancel: 0 },
      createdAt: at + 15 * min,
    });
    conv.mode = "HUMAN";
    conv.updatedAt = at + 15 * min;
    run.steps.push({ key: "ai_analysis", label: "Analyse IA", at: at + 15 * min });
    run.steps.push({ key: "human_review", label: "Revue agent humain", at: at + 15 * min });
    run.currentStep = "human_review";
    run.status = "WAITING_HUMAN";
    return;
  }

  const confirmed = cfg.outcome === "CONFIRMED";
  const customerAt = at + 5 * min;
  const doneAt = at + 6 * min;

  mkMsg(d, conv.id, order.orgId, "CUSTOMER", replies[0], null, customerAt);
  run.steps.push({ key: "ai_analysis", label: "Analyse IA", at: doneAt });
  run.steps.push({ key: "gateway", label: "Passerelle de décision", at: doneAt });

  const decision = confirmed ? "CONFIRM" : "CANCEL";
  const confidence = confirmed ? 0.97 : 0.95;

  d.aiDecisionLogs.unshift({
    id: "aid_seed_" + order.id,
    orderId: order.id,
    conversationId: conv.id,
    orgId: order.orgId,
    input: replies[0],
    decision,
    confidence,
    reasoning: confirmed
      ? "Signaux de confirmation détectés (oui, confirmer)"
      : "Signaux d'annulation détectés (non, ne veux plus)",
    scores: confirmed ? { confirm: 2, cancel: 0 } : { confirm: 0, cancel: 2 },
    createdAt: doneAt,
  });

  mkMsg(
    d,
    conv.id,
    order.orgId,
    "AI",
    confirmed ? confirmText(order) : cancelText(order),
    { decision, confidence },
    doneAt
  );

  order.status = confirmed ? "CONFIRMED" : "CANCELLED";
  order.resolvedAt = doneAt;
  conv.status = "CLOSED";
  conv.updatedAt = doneAt;

  run.path = decision;
  run.status = "COMPLETED";
  run.finishedAt = doneAt;
  run.currentStep = confirmed ? "confirmed" : "cancelled";
  run.steps.push({
    key: confirmed ? "confirmed" : "cancelled",
    label: confirmed ? "Commande confirmée" : "Commande annulée",
    at: doneAt,
  });

  if (confirmed) {
    // Invariant PRD respecté dans le seed : DeliveryRequest uniquement si CONFIRMED
    const tracking = "MC-" + Math.random().toString(36).slice(2, 8).toUpperCase();
    d.deliveryRequests.unshift({
      id: "dlv_seed_" + order.id,
      orderId: order.id,
      orgId: order.orgId,
      carrier: "MOCK_CARRIER",
      tracking,
      status: "CREATED",
      address: order.customerAddress + ", " + order.city,
      eta: doneAt + 3 * 864e5,
      createdAt: doneAt + 1000,
    });
    mkMsg(
      d,
      conv.id,
      order.orgId,
      "SYSTEM",
      `Livraison créée via MockCarrier — suivi ${tracking}, livraison estimée sous 72 h.`,
      null,
      doneAt + 1000
    );
  }
}
