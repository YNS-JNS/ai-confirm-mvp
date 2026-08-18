/* Panneau de conversation — utilisé dans Order detail et Inbox.
   Permet de simuler le client, de voir l'IA travailler en direct,
   et à un agent humain de prendre la main. */

import { useEffect, useRef, useState } from "react";
import { fmtTime, getTyping } from "../lib/engine";
import { api } from "../lib/services";
import type { Message } from "../lib/types";
import { useDB } from "../state";
import { Button, cx, DecisionChip, Icon, ModeChip, toast } from "./ui";

const QUICK_REPLIES = [
  "Oui, je confirme",
  "Non, je ne veux plus",
  "Je sais pas, c'est lequel déjà ?",
];

function initials(name: string): string {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function Bubble({ m }: { m: Message }) {
  if (m.author === "SYSTEM") {
    return (
      <div className="a-fade-up flex justify-center">
        <span className="max-w-[85%] rounded-full bg-pine-100 px-3 py-1 text-center text-[11px] leading-snug text-inksoft">
          {m.text}
        </span>
      </div>
    );
  }
  const isCustomer = m.author === "CUSTOMER";
  return (
    <div
      className={cx(
        "a-fade-up flex items-end gap-2",
        isCustomer ? "justify-start" : "justify-end"
      )}
    >
      {isCustomer && (
        <span className="mb-4 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-pine-200 font-mono text-[10px] font-semibold text-pine-800">
          CL
        </span>
      )}
      <div className={cx("max-w-[80%]", !isCustomer && "text-right")}>
        <div
          className={cx(
            "inline-block rounded-xl px-3.5 py-2.5 text-left text-sm leading-relaxed shadow-sm",
            isCustomer && "rounded-bl-sm border border-line bg-white text-ink",
            m.author === "AI" && "rounded-br-sm bg-pine-900 text-pine-100",
            m.author === "HUMAN" && "rounded-br-sm bg-moss-600 text-white"
          )}
        >
          {!isCustomer && (
            <span
              className={cx(
                "mb-0.5 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-widest",
                m.author === "AI" ? "text-limey-400" : "text-moss-200"
              )}
            >
              <Icon name={m.author === "AI" ? "bot" : "user"} className="h-3 w-3" />
              {m.author === "AI" ? "Agent IA" : "Agent humain"}
            </span>
          )}
          {m.text}
        </div>
        <div className="mt-1 flex items-center gap-2 px-1 text-[10px] text-inksoft">
          {isCustomer && <span className="font-semibold">Client</span>}
          <span className="font-mono">{fmtTime(m.createdAt)}</span>
          {m.meta?.decision && (
            <DecisionChip decision={m.meta.decision} confidence={m.meta.confidence} />
          )}
        </div>
      </div>
      {!isCustomer && (
        <span
          className={cx(
            "mb-4 flex h-7 w-7 shrink-0 items-center justify-center rounded-full",
            m.author === "AI" ? "bg-pine-900 text-limey-400" : "bg-moss-600 text-white"
          )}
        >
          <Icon name={m.author === "AI" ? "bot" : "user"} className="h-3.5 w-3.5" />
        </span>
      )}
    </div>
  );
}

export function ConversationPanel({ orderId }: { orderId: string }) {
  const db = useDB();
  const [clientText, setClientText] = useState("");
  const [humanText, setHumanText] = useState("");
  const [busyClient, setBusyClient] = useState(false);
  const [busyHuman, setBusyHuman] = useState(false);
  const [resolving, setResolving] = useState<null | "CONFIRM" | "CANCEL">(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const order = db.orders.find((o) => o.id === orderId);
  const conv = db.conversations.find((c) => c.orderId === orderId);
  const messages = db.messages
    .filter((m) => m.conversationId === conv?.id)
    .sort((a, b) => a.createdAt - b.createdAt);
  const typing = getTyping() === conv?.id;
  const pending = order?.status === "PENDING_CONFIRMATION";

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, typing, conv?.mode]);

  if (!order || !conv) return null;

  const sendClient = async (text: string) => {
    if (!text.trim() || busyClient || typing) return;
    setClientText("");
    setBusyClient(true);
    try {
      await api.customerReply(orderId, text);
    } finally {
      setBusyClient(false);
    }
  };

  const sendHuman = async () => {
    if (!humanText.trim() || busyHuman) return;
    const t = humanText;
    setHumanText("");
    setBusyHuman(true);
    try {
      await api.humanReply(orderId, t);
    } finally {
      setBusyHuman(false);
    }
  };

  const resolve = async (path: "CONFIRM" | "CANCEL") => {
    setResolving(path);
    try {
      await api.humanResolve(orderId, path);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Erreur", "err");
    } finally {
      setResolving(null);
    }
  };

  return (
    <div className="flex flex-col">
      {/* bandeau canal */}
      <div className="mb-3 flex items-center justify-between gap-2 rounded-lg border border-line bg-pine-50/70 px-3 py-2">
        <span className="flex items-center gap-2 text-xs text-inksoft">
          <Icon name="chat" className="h-3.5 w-3.5 text-moss-600" />
          WhatsApp <span className="text-pine-300">(mock)</span>
          <span className="hidden font-mono text-[11px] text-ink sm:inline">
            {order.customerPhone}
          </span>
        </span>
        <ModeChip conv={conv} />
      </div>

      {/* fil de messages */}
      <div
        ref={scrollRef}
        className="bg-dots h-[360px] space-y-3 overflow-y-auto rounded-lg border border-line bg-paper p-4"
      >
        {messages.length === 0 && !typing && (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-sm text-inksoft">
            <Icon name="clock" className="h-5 w-5" />
            Le workflow prépare le message de confirmation…
          </div>
        )}
        {messages.map((m) => (
          <Bubble key={m.id} m={m} />
        ))}
        {typing && (
          <div className="a-fade-up flex items-end justify-end gap-2">
            <div className="rounded-xl rounded-br-sm bg-pine-900 px-4 py-3 shadow-sm">
              <span className="flex items-center gap-1">
                <span className="typing-dot h-1.5 w-1.5 rounded-full bg-limey-400" />
                <span className="typing-dot h-1.5 w-1.5 rounded-full bg-limey-400" />
                <span className="typing-dot h-1.5 w-1.5 rounded-full bg-limey-400" />
              </span>
            </div>
            <span className="mb-1 flex h-7 w-7 items-center justify-center rounded-full bg-pine-900 text-limey-400">
              <Icon name="bot" className="h-3.5 w-3.5" />
            </span>
          </div>
        )}
      </div>

      {/* contrôles */}
      {pending ? (
        <div className="mt-3 space-y-3">
          {conv.mode === "HUMAN" && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-xs text-blue-900">
              <Icon name="hand" className="h-4 w-4 shrink-0" />
              <span className="flex-1 leading-snug">
                Conversation en mode <strong>humain</strong> — l'IA est en pause.
                Répondez puis clôturez la commande.
              </span>
              <Button
                size="sm"
                variant="primary"
                icon="check"
                loading={resolving === "CONFIRM"}
                disabled={resolving !== null}
                onClick={() => resolve("CONFIRM")}
              >
                Confirmer
              </Button>
              <Button
                size="sm"
                variant="dangerGhost"
                icon="x"
                loading={resolving === "CANCEL"}
                disabled={resolving !== null}
                onClick={() => resolve("CANCEL")}
              >
                Annuler
              </Button>
            </div>
          )}

          {conv.mode === "HUMAN" && (
            <div className="flex items-center gap-2">
              <input
                value={humanText}
                onChange={(e) => setHumanText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendHuman()}
                placeholder="Répondre en tant qu'agent humain…"
                className="w-full rounded-lg border border-line bg-white/80 px-3 py-2 text-sm outline-none transition focus:border-moss-500 focus:ring-2 focus:ring-moss-500/25"
              />
              <Button
                variant="dark"
                icon="send"
                loading={busyHuman}
                onClick={sendHuman}
                disabled={!humanText.trim()}
              >
                Envoyer
              </Button>
            </div>
          )}

          {/* Simulateur client */}
          <div className="rounded-lg border border-dashed border-pine-200 bg-pine-50/50 p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-inksoft">
                Simuler la réponse du client
              </span>
              {conv.mode === "AI" && (
                <Button
                  size="sm"
                  variant="ghost"
                  icon="hand"
                  onClick={() => api.humanTakeover(orderId)}
                  title="Interrompre l'IA et prendre la conversation"
                >
                  Prendre la conversation
                </Button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {QUICK_REPLIES.map((q) => (
                <button
                  key={q}
                  onClick={() => sendClient(q)}
                  disabled={busyClient || (typing && conv.mode === "AI")}
                  className={cx(
                    "rounded-full border border-pine-200 bg-white px-3 py-1.5 text-xs font-medium text-pine-800 transition",
                    "hover:border-moss-500 hover:bg-moss-50 hover:text-moss-700 active:translate-y-px",
                    "disabled:pointer-events-none disabled:opacity-40"
                  )}
                >
                  « {q} »
                </button>
              ))}
              <span className="mx-1 hidden h-4 w-px bg-pine-200 sm:block" />
              <input
                value={clientText}
                onChange={(e) => setClientText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendClient(clientText)}
                placeholder="Réponse libre… ex : « peut-être plus tard »"
                disabled={busyClient || (typing && conv.mode === "AI")}
                className="min-w-[160px] flex-1 rounded-lg border border-line bg-white px-3 py-1.5 text-xs outline-none transition focus:border-moss-500 focus:ring-2 focus:ring-moss-500/25 disabled:opacity-40"
              />
              <Button
                size="sm"
                variant="outline"
                icon="send"
                loading={busyClient}
                disabled={!clientText.trim() || (typing && conv.mode === "AI")}
                onClick={() => sendClient(clientText)}
              >
                Envoyer
              </Button>
            </div>
            {typing && conv.mode === "AI" && (
              <p className="mt-2 flex items-center gap-1.5 text-[11px] text-moss-700">
                <span className="dot-live h-1.5 w-1.5 rounded-full bg-moss-500" />
                L'IA analyse la réponse…
              </p>
            )}
          </div>
        </div>
      ) : (
        <div
          className={cx(
            "mt-3 flex items-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-medium",
            order.status === "CONFIRMED"
              ? "border-moss-200 bg-moss-50 text-moss-800"
              : "border-red-200 bg-red-50 text-red-800"
          )}
        >
          <Icon name={order.status === "CONFIRMED" ? "check" : "x"} className="h-4 w-4" />
          Conversation clôturée — commande {order.status === "CONFIRMED" ? "confirmée" : "annulée"}.
        </div>
      )}
    </div>
  );
}
