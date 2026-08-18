/* ------------------------------------------------------------------ */
/* Modèle de données — MVP (aligné sur le PRD, entités minimales)      */
/* ------------------------------------------------------------------ */

export type OrderStatus = "PENDING_CONFIRMATION" | "CONFIRMED" | "CANCELLED";
export type AIDecisionKind = "CONFIRM" | "CANCEL" | "CLARIFY" | "HANDOFF";
export type MessageAuthor = "AI" | "CUSTOMER" | "HUMAN" | "SYSTEM";
export type ConversationMode = "AI" | "HUMAN";
export type ConversationStatus = "OPEN" | "CLOSED";
export type RunStatus = "RUNNING" | "WAITING_HUMAN" | "COMPLETED";
export type RunPath = "CONFIRM" | "CANCEL";
export type NotificationKind =
  | "ORDER"
  | "CONFIRM"
  | "CANCEL"
  | "HANDOFF"
  | "DELIVERY"
  | "INFO";

export interface Organization {
  id: string;
  name: string;
  createdAt: number;
  settings: { aiThreshold: number };
}

export interface User {
  id: string;
  orgId: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: number;
}

export interface Order {
  id: string;
  number: number;
  orgId: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  city: string;
  total: number;
  paymentMethod: "COD";
  status: OrderStatus;
  source: string;
  createdAt: number;
  resolvedAt: number | null;
}

export interface OrderItem {
  id: string;
  orderId: string;
  orgId: string;
  name: string;
  qty: number;
  price: number;
}

export interface Conversation {
  id: string;
  orderId: string;
  orgId: string;
  channel: "WHATSAPP_MOCK";
  mode: ConversationMode;
  status: ConversationStatus;
  createdAt: number;
  updatedAt: number;
}

export interface MessageMeta {
  decision?: AIDecisionKind;
  confidence?: number;
}

export interface Message {
  id: string;
  conversationId: string;
  orgId: string;
  author: MessageAuthor;
  text: string;
  meta: MessageMeta | null;
  createdAt: number;
}

export interface WorkflowStep {
  key: string;
  label: string;
  at: number;
}

export interface WorkflowRun {
  id: string;
  orderId: string;
  orgId: string;
  engine: string;
  status: RunStatus;
  currentStep: string;
  path: RunPath | null;
  startedAt: number;
  finishedAt: number | null;
  steps: WorkflowStep[];
}

export interface AIDecisionLog {
  id: string;
  orderId: string;
  conversationId: string;
  orgId: string;
  input: string;
  decision: AIDecisionKind;
  confidence: number;
  reasoning: string;
  scores: { confirm: number; cancel: number };
  createdAt: number;
}

export interface DeliveryRequest {
  id: string;
  orderId: string;
  orgId: string;
  carrier: string;
  tracking: string;
  status: "CREATED";
  address: string;
  eta: number;
  createdAt: number;
}

export interface AppNotification {
  id: string;
  orgId: string;
  kind: NotificationKind;
  text: string;
  orderId: string | null;
  read: boolean;
  createdAt: number;
}

export interface NewOrderPayload {
  source: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  city: string;
  items: { name: string; qty: number; price: number }[];
}

/** Décision structurée retournée par l'AIService (contrat du PRD). */
export interface AIDecision {
  decision: AIDecisionKind;
  confidence: number;
  message: string;
  reasoning: string;
  scores: { confirm: number; cancel: number };
}

export interface DB {
  orgs: Organization[];
  users: User[];
  orders: Order[];
  orderItems: OrderItem[];
  conversations: Conversation[];
  messages: Message[];
  workflowRuns: WorkflowRun[];
  aiDecisionLogs: AIDecisionLog[];
  deliveryRequests: DeliveryRequest[];
  notifications: AppNotification[];
  seq: Record<string, number>;
}

/* ---------- libellés ---------- */

export const STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING_CONFIRMATION: "En attente",
  CONFIRMED: "Confirmée",
  CANCELLED: "Annulée",
};

export const DECISION_LABEL: Record<AIDecisionKind, string> = {
  CONFIRM: "Confirmation",
  CANCEL: "Annulation",
  CLARIFY: "Clarification",
  HANDOFF: "Handoff humain",
};

export const RUN_LABEL: Record<RunStatus, string> = {
  RUNNING: "En cours",
  WAITING_HUMAN: "Agent requis",
  COMPLETED: "Terminé",
};
