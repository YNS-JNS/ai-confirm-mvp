/* Bibliothèque UI : icônes SVG inline, primitives, toasts. */

import {
  useSyncExternalStore,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from "react";
import type {
  AIDecisionKind,
  Conversation,
  OrderStatus,
  RunStatus,
  WorkflowRun,
} from "../lib/types";
import { DECISION_LABEL, RUN_LABEL, STATUS_LABEL } from "../lib/types";

export function cx(
  ...xs: (string | false | null | undefined)[]
): string {
  return xs.filter(Boolean).join(" ");
}

/* ================= icônes ================= */

export type IconName =
  | "logo"
  | "grid"
  | "package"
  | "chat"
  | "flow"
  | "gear"
  | "bell"
  | "plus"
  | "phone"
  | "truck"
  | "bot"
  | "user"
  | "spark"
  | "send"
  | "check"
  | "x"
  | "clock"
  | "logout"
  | "chevronRight"
  | "chevronLeft"
  | "alert"
  | "shield"
  | "store"
  | "arrowRight"
  | "inbox"
  | "hand"
  | "banknote"
  | "mapPin"
  | "refresh"
  | "zap"
  | "sliders";

const PATHS: Record<IconName, ReactNode> = {
  logo: (
    <>
      <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H12l-5 4v-4h-.5A2.5 2.5 0 0 1 4 13.5v-7z" />
      <path d="M8.8 10.2l2.3 2.3 4.3-4.3" />
    </>
  ),
  grid: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
    </>
  ),
  package: (
    <>
      <path d="M21 8l-9-4.5L3 8v8l9 4.5L21 16V8z" />
      <path d="M3 8l9 4.5L21 8" />
      <path d="M12 20.5v-8" />
      <path d="M7.5 5.8l9 4.4" />
    </>
  ),
  chat: (
    <>
      <path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8l-6 4V6z" />
      <path d="M8.5 8.5h7M8.5 11.5h4.5" />
    </>
  ),
  flow: (
    <>
      <circle cx="5.5" cy="6" r="2.2" />
      <circle cx="18.5" cy="6" r="2.2" />
      <circle cx="12" cy="18" r="2.2" />
      <path d="M7.7 6h8.6" />
      <path d="M6.6 8l4 7.8M17.4 8l-4 7.8" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 2.8v2.6M12 18.6v2.6M4.5 12H1.9M22.1 12h-2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8" />
    </>
  ),
  bell: (
    <>
      <path d="M18 8.4a6 6 0 1 0-12 0c0 6.6-2.5 7.6-2.5 7.6h17S18 15 18 8.4z" />
      <path d="M10.3 20.5a2 2 0 0 0 3.4 0" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  phone: (
    <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8 10a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.7 2z" />
  ),
  truck: (
    <>
      <path d="M14 17V6a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v11h2" />
      <path d="M14 9h4l3 3v5h-2" />
      <circle cx="7.5" cy="17.5" r="2" />
      <circle cx="16.5" cy="17.5" r="2" />
      <path d="M9.5 17.5h5" />
    </>
  ),
  bot: (
    <>
      <rect x="5" y="8" width="14" height="10.5" rx="2.5" />
      <path d="M12 8V4.8" />
      <circle cx="12" cy="3.8" r="1" />
      <path d="M9.3 12.5v2M14.7 12.5v2" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M4.8 20.4a7.2 7.2 0 0 1 14.4 0" />
    </>
  ),
  spark: (
    <>
      <path d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4L12 3z" />
      <path d="M18.5 16.5l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2z" />
    </>
  ),
  send: (
    <>
      <path d="M21.5 2.5L11 13" />
      <path d="M21.5 2.5l-6.8 19-3.7-8.5-8.5-3.7 19-6.8z" />
    </>
  ),
  check: <path d="M4.5 12.5l5 5L19.5 6.5" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  logout: (
    <>
      <path d="M9 21H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3" />
      <path d="M16 17l5-5-5-5" />
      <path d="M21 12H9" />
    </>
  ),
  chevronRight: <path d="M9 6l6 6-6 6" />,
  chevronLeft: <path d="M15 6l-6 6 6 6" />,
  alert: (
    <>
      <path d="M12 3.5L22 21H2L12 3.5z" />
      <path d="M12 10v4.5" />
      <path d="M12 17.6v.1" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3l8 3v5.5c0 4.6-3.4 7.8-8 9.5-4.6-1.7-8-4.9-8-9.5V6l8-3z" />
      <path d="M8.8 12l2.3 2.3 4.1-4.1" />
    </>
  ),
  store: (
    <>
      <path d="M4.5 10.5V20h15v-9.5" />
      <path d="M3 7l1.8-3.5h14.4L21 7a2.6 2.6 0 0 1-5.2 0A2.6 2.6 0 0 1 12 7a2.6 2.6 0 0 1-3.8 0A2.6 2.6 0 0 1 3 7z" />
      <path d="M9.5 20v-5h5v5" />
    </>
  ),
  arrowRight: (
    <>
      <path d="M4 12h15" />
      <path d="M13 6l6 6-6 6" />
    </>
  ),
  inbox: (
    <>
      <path d="M22 12.5h-6l-2 3h-4l-2-3H2" />
      <path d="M5.4 5.6L2 12.5V18a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5.5l-3.4-6.9A2 2 0 0 0 16.8 4.5H7.2a2 2 0 0 0-1.8 1.1z" />
    </>
  ),
  hand: (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M2.8 20.5a6.2 6.2 0 0 1 12.4 0" />
      <path d="M16.5 8.5H22M19.7 6l2.5 2.5-2.5 2.5" />
    </>
  ),
  banknote: (
    <>
      <rect x="2.5" y="6" width="19" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.6" />
      <path d="M6 10v.1M18 14v.1" />
    </>
  ),
  mapPin: (
    <>
      <path d="M12 21.5s-7.5-6-7.5-11.5a7.5 7.5 0 0 1 15 0C19.5 15.5 12 21.5 12 21.5z" />
      <circle cx="12" cy="10" r="2.6" />
    </>
  ),
  refresh: (
    <>
      <path d="M3 12a9 9 0 0 1 15.3-6.4L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-15.3 6.4L3 16" />
      <path d="M3 21v-5h5" />
    </>
  ),
  zap: <path d="M13 2.5L4.5 14H11l-1 7.5L18.5 10H12l1-7.5z" />,
  sliders: (
    <>
      <path d="M5 21v-6.5M5 10.5V3M12 21v-9M12 8V3M19 21v-4.5M19 12.5V3" />
      <path d="M2.5 14.5h5M9.5 8h5M16.5 16.5h5" />
    </>
  ),
};

export function Icon({
  name,
  className = "h-4 w-4",
  strokeWidth = 1.8,
}: {
  name: IconName;
  className?: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  );
}

export function Spinner({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={cx(className, "animate-spin")} aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/* ================= boutons ================= */

type BtnVariant =
  | "primary"
  | "lime"
  | "dark"
  | "outline"
  | "ghost"
  | "danger"
  | "dangerGhost";

const BTN_VARIANT: Record<BtnVariant, string> = {
  primary: "bg-moss-600 text-white hover:bg-moss-700 shadow-sm",
  lime: "bg-limey-400 text-pine-950 hover:bg-limey-300 font-semibold shadow-sm",
  dark: "bg-pine-900 text-pine-100 hover:bg-pine-800",
  outline: "border border-line bg-card text-ink hover:bg-pine-50",
  ghost: "text-inksoft hover:bg-pine-100/70 hover:text-ink",
  danger: "bg-red-600 text-white hover:bg-red-700 shadow-sm",
  dangerGhost: "border border-red-200 text-red-700 hover:bg-red-50",
};

const BTN_SIZE = {
  sm: "px-2.5 py-1.5 text-xs rounded-md gap-1.5",
  md: "px-3.5 py-2 text-sm rounded-lg gap-2",
  lg: "px-5 py-2.5 text-sm rounded-lg gap-2",
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  icon,
  className,
  children,
  disabled,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: BtnVariant;
  size?: keyof typeof BTN_SIZE;
  loading?: boolean;
  icon?: IconName;
}) {
  return (
    <button
      className={cx(
        "inline-flex items-center justify-center font-medium transition-all duration-150 active:translate-y-px",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss-500",
        "disabled:pointer-events-none disabled:opacity-50",
        BTN_VARIANT[variant],
        BTN_SIZE[size],
        className
      )}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? <Spinner className="h-3.5 w-3.5" /> : icon ? <Icon name={icon} className="h-4 w-4" /> : null}
      {children}
    </button>
  );
}

/* ================= badges & puces ================= */

const STATUS_STYLE: Record<OrderStatus, { chip: string; dot: string }> = {
  PENDING_CONFIRMATION: {
    chip: "bg-amber-100 text-amber-900 border-amber-200",
    dot: "bg-amber-500",
  },
  CONFIRMED: {
    chip: "bg-moss-100 text-moss-800 border-moss-200",
    dot: "bg-moss-500",
  },
  CANCELLED: {
    chip: "bg-red-100 text-red-800 border-red-200",
    dot: "bg-red-500",
  },
};

export function StatusPill({
  status,
  className,
}: {
  status: OrderStatus;
  className?: string;
}) {
  const s = STATUS_STYLE[status];
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap transition-colors",
        s.chip,
        className
      )}
    >
      <span className={cx("h-1.5 w-1.5 rounded-full", s.dot)} />
      {STATUS_LABEL[status]}
    </span>
  );
}

export function ModeChip({ conv }: { conv: Conversation }) {
  if (conv.status === "CLOSED")
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-pine-100 px-2 py-0.5 text-[11px] font-semibold text-inksoft">
        <span className="h-1.5 w-1.5 rounded-full bg-pine-300" />
        Clôturée
      </span>
    );
  if (conv.mode === "HUMAN")
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-2 py-0.5 text-[11px] font-semibold text-white">
        <span className="dot-handoff h-1.5 w-1.5 rounded-full bg-blue-200" />
        Agent humain
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-pine-900 px-2 py-0.5 text-[11px] font-semibold text-limey-300">
      <span className="dot-live h-1.5 w-1.5 rounded-full bg-limey-400" />
      IA active
    </span>
  );
}

const RUN_STYLE: Record<RunStatus, string> = {
  RUNNING: "bg-amber-100 text-amber-900 border-amber-200",
  WAITING_HUMAN: "bg-blue-100 text-blue-800 border-blue-200",
  COMPLETED: "bg-pine-100 text-inksoft border-line",
};

export function RunChip({ run }: { run: WorkflowRun }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap",
        RUN_STYLE[run.status]
      )}
    >
      {run.status === "RUNNING" && (
        <span className="dot-live h-1.5 w-1.5 rounded-full bg-amber-500" />
      )}
      {run.status === "WAITING_HUMAN" && (
        <span className="dot-handoff h-1.5 w-1.5 rounded-full bg-blue-500" />
      )}
      {RUN_LABEL[run.status]}
    </span>
  );
}

const DECISION_STYLE: Record<AIDecisionKind, string> = {
  CONFIRM: "bg-moss-100 text-moss-800",
  CANCEL: "bg-red-100 text-red-700",
  CLARIFY: "bg-amber-100 text-amber-900",
  HANDOFF: "bg-blue-100 text-blue-800",
};

export function DecisionChip({
  decision,
  confidence,
}: {
  decision: AIDecisionKind;
  confidence?: number;
}) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wide",
        DECISION_STYLE[decision]
      )}
    >
      {DECISION_LABEL[decision]}
      {confidence !== undefined && (
        <span className="opacity-70">· {Math.round(confidence * 100)} %</span>
      )}
    </span>
  );
}

export function ConfidenceBar({ value }: { value: number }) {
  const color =
    value >= 0.7 ? "bg-moss-500" : value >= 0.45 ? "bg-amber-500" : "bg-red-500";
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-pine-100">
      <div
        className={cx("a-bar h-full rounded-full", color)}
        style={{ width: Math.round(value * 100) + "%" }}
      />
    </div>
  );
}

/* ================= cartes & champs ================= */

export function Card({
  title,
  subtitle,
  action,
  children,
  className,
  bodyClassName,
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section
      className={cx(
        "rounded-xl border border-line bg-card shadow-[0_1px_2px_rgba(23,37,31,0.05)]",
        className
      )}
    >
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <div>
            <h3 className="font-display text-[15px] font-semibold text-ink">{title}</h3>
            {subtitle && <p className="mt-0.5 text-xs text-inksoft">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={cx("p-5", bodyClassName)}>{children}</div>
    </section>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-inksoft">
        {label}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs text-inksoft/80">{hint}</span>}
    </label>
  );
}

const INPUT_CLS =
  "w-full rounded-lg border border-line bg-white/80 px-3 py-2 text-sm text-ink placeholder:text-inksoft/50 transition outline-none focus:border-moss-500 focus:ring-2 focus:ring-moss-500/25";

export function Input({
  className,
  ...rest
}: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx(INPUT_CLS, className)} {...rest} />;
}

export function TextArea({
  className,
  ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx(INPUT_CLS, "resize-none", className)} {...rest} />;
}

export function EmptyState({
  icon,
  title,
  desc,
  action,
}: {
  icon: IconName;
  title: string;
  desc?: string;
  action?: ReactNode;
}) {
  return (
    <div className="a-fade-up flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-pine-200 bg-pine-50/50 px-6 py-14 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-pine-900 text-limey-300">
        <Icon name={icon} className="h-6 w-6" />
      </div>
      <h3 className="font-display text-lg font-semibold text-ink">{title}</h3>
      {desc && <p className="max-w-sm text-sm text-inksoft">{desc}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/* ================= toasts ================= */

interface ToastItem {
  id: string;
  text: string;
  kind: "ok" | "err" | "info";
}

let toasts: ToastItem[] = [];
const toastListeners = new Set<() => void>();

function emitToasts() {
  toastListeners.forEach((f) => f());
}

export function toast(text: string, kind: ToastItem["kind"] = "info") {
  const id = Math.random().toString(36).slice(2);
  toasts = [...toasts, { id, text, kind }];
  emitToasts();
  setTimeout(() => {
    toasts = toasts.filter((t) => t.id !== id);
    emitToasts();
  }, 4200);
}

const TOAST_ACCENT: Record<ToastItem["kind"], { border: string; icon: IconName; iconCls: string }> = {
  ok: { border: "border-l-moss-400", icon: "check", iconCls: "text-moss-300" },
  err: { border: "border-l-red-400", icon: "alert", iconCls: "text-red-300" },
  info: { border: "border-l-blue-400", icon: "bell", iconCls: "text-blue-300" },
};

export function ToastHost() {
  const list = useSyncExternalStore(
    (fn) => {
      toastListeners.add(fn);
      return () => {
        toastListeners.delete(fn);
      };
    },
    () => toasts
  );
  return (
    <div className="pointer-events-none fixed right-4 bottom-4 z-[70] flex w-[min(92vw,380px)] flex-col gap-2">
      {list.map((t) => {
        const a = TOAST_ACCENT[t.kind];
        return (
          <div
            key={t.id}
            className={cx(
              "a-toast pointer-events-auto flex items-start gap-2.5 rounded-lg border-l-4 bg-pine-950/95 px-3.5 py-3 text-sm text-pine-100 shadow-xl backdrop-blur",
              a.border
            )}
          >
            <Icon name={a.icon} className={cx("mt-0.5 h-4 w-4 shrink-0", a.iconCls)} />
            <span className="leading-snug">{t.text}</span>
            <button
              onClick={() => {
                toasts = toasts.filter((x) => x.id !== t.id);
                emitToasts();
              }}
              className="ml-auto shrink-0 rounded p-0.5 text-pine-400 transition hover:bg-pine-800 hover:text-pine-100"
              aria-label="Fermer"
            >
              <Icon name="x" className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
