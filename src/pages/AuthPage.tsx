/* Écran d'authentification — Register / Login + aperçu animé du produit. */

import { useEffect, useState, type FormEvent } from "react";
import { api } from "../lib/services";
import { Button, cx, Icon, toast } from "../components/ui";

const SCRIPT: { from: "AI" | "CUSTOMER" | "SYSTEM"; text: string }[] = [
  {
    from: "AI",
    text: "Bonjour Yasmine, ici l'assistant de Boutique Nora. Votre commande #1046 (Casque Aura ANC) — 89 €, payable à la livraison. Souhaitez-vous la confirmer ?",
  },
  { from: "CUSTOMER", text: "Oui je confirme" },
  {
    from: "AI",
    text: "Merci Yasmine ! Votre commande est confirmée — livraison sous 48 h.",
  },
  { from: "SYSTEM", text: "CONFIRMÉE · DeliveryRequest MC-8F3K2A créée" },
];

function LivePreview() {
  const [count, setCount] = useState(0);
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const timers: number[] = [];
    const later = (ms: number, fn: () => void) =>
      timers.push(window.setTimeout(() => !cancelled && fn(), ms));

    const step = (i: number) => {
      if (i >= SCRIPT.length) {
        later(3000, () => {
          setCount(0);
          step(0);
        });
        return;
      }
      setTyping(true);
      later(i === 0 ? 900 : 1100, () => {
        setTyping(false);
        setCount(i + 1);
        later(1400, () => step(i + 1));
      });
    };
    step(0);
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, []);

  return (
    <div className="w-full max-w-md rounded-2xl border border-pine-700 bg-pine-900/80 p-4 shadow-2xl">
      <div className="mb-3 flex items-center justify-between border-b border-pine-800 pb-3">
        <span className="flex items-center gap-2 text-xs font-semibold text-pine-200">
          <Icon name="chat" className="h-4 w-4 text-limey-400" />
          Conversation en direct
        </span>
        <span className="flex items-center gap-1.5 text-[10px] font-medium text-pine-400">
          <span className="dot-live h-1.5 w-1.5 rounded-full bg-limey-400" />
          workflow actif
        </span>
      </div>
      <div className="min-h-[240px] space-y-3">
        {SCRIPT.slice(0, count).map((m, i) =>
          m.from === "SYSTEM" ? (
            <div key={i} className="a-fade-up flex justify-center">
              <span className="rounded-full bg-limey-400/15 px-3 py-1 font-mono text-[10px] font-semibold tracking-wide text-limey-300">
                {m.text}
              </span>
            </div>
          ) : (
            <div
              key={i}
              className={cx(
                "a-fade-up flex",
                m.from === "CUSTOMER" ? "justify-start" : "justify-end"
              )}
            >
              <div
                className={cx(
                  "max-w-[85%] rounded-xl px-3.5 py-2.5 text-[13px] leading-relaxed",
                  m.from === "CUSTOMER"
                    ? "rounded-bl-sm bg-pine-800 text-pine-100"
                    : "rounded-br-sm bg-pine-100 text-pine-950"
                )}
              >
                {m.from === "AI" && (
                  <span className="mb-0.5 flex items-center gap-1 text-[9px] font-bold tracking-[0.15em] text-moss-700 uppercase">
                    <Icon name="bot" className="h-3 w-3" /> Agent IA
                  </span>
                )}
                {m.text}
              </div>
            </div>
          )
        )}
        {typing && (
          <div className="a-fade-up flex justify-end">
            <div className="flex items-center gap-1 rounded-xl rounded-br-sm bg-pine-100 px-4 py-3">
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-pine-700" />
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-pine-700" />
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-pine-700" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function AuthPage() {
  const [mode, setMode] = useState<"login" | "register">("register");
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === "register")
        await api.register({ name, email, password, company });
      else await api.login(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inconnue");
    } finally {
      setBusy(false);
    }
  };

  const demo = async () => {
    setDemoBusy(true);
    setError(null);
    try {
      await api.login("demo@confirma.app", "demo1234");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Erreur", "err");
    } finally {
      setDemoBusy(false);
    }
  };

  const inputCls =
    "w-full rounded-lg border border-line bg-white/80 px-3.5 py-2.5 text-sm outline-none transition focus:border-moss-500 focus:ring-2 focus:ring-moss-500/25 placeholder:text-inksoft/50";

  return (
    <div className="flex h-full">
      {/* panneau produit */}
      <div className="bg-dots relative hidden w-1/2 flex-col justify-between overflow-hidden bg-pine-950 p-10 lg:flex">
        <div className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-moss-700/25 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 -bottom-24 h-80 w-80 rounded-full bg-limey-500/10 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-limey-400 text-pine-950">
            <Icon name="logo" className="h-6 w-6" strokeWidth={2} />
          </span>
          <div>
            <p className="font-display text-xl font-bold tracking-tight text-white">
              Confirma
            </p>
            <p className="text-[10px] font-semibold tracking-[0.2em] text-pine-400 uppercase">
              AI Order Confirmation Platform
            </p>
          </div>
        </div>

        <div className="relative z-10 space-y-8">
          <div>
            <h1 className="font-display text-4xl leading-[1.08] font-bold tracking-tight text-white">
              Chaque commande COD
              <br />
              confirmée par l'IA,
              <br />
              <span className="text-limey-400">en quelques secondes.</span>
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-pine-300">
              Nouvelle commande → workflow de confirmation → l'agent IA contacte
              le client → analyse de la réponse → CONFIRMED ou CANCELLED →
              livraison créée automatiquement.
            </p>
          </div>
          <LivePreview />
        </div>

        <div className="relative flex items-center gap-2 text-[11px] font-semibold tracking-wide text-pine-400">
          <span className="flex items-center gap-1.5">
            <Icon name="store" className="h-3.5 w-3.5" /> Connecteurs
          </span>
          <Icon name="arrowRight" className="h-3 w-3" />
          <span className="flex items-center gap-1.5">
            <Icon name="flow" className="h-3.5 w-3.5" /> Workflows
          </span>
          <Icon name="arrowRight" className="h-3 w-3" />
          <span className="flex items-center gap-1.5">
            <Icon name="spark" className="h-3.5 w-3.5" /> IA
          </span>
          <Icon name="arrowRight" className="h-3 w-3" />
          <span className="flex items-center gap-1.5">
            <Icon name="truck" className="h-3.5 w-3.5" /> Transporteurs
          </span>
        </div>
      </div>

      {/* formulaire */}
      <div className="bg-dots flex flex-1 items-center justify-center overflow-y-auto bg-paper p-6">
        <div className="a-fade-up w-full max-w-md">
          <div className="mb-6 flex items-center gap-2.5 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-pine-950 text-limey-400">
              <Icon name="logo" className="h-5 w-5" strokeWidth={2} />
            </span>
            <span className="font-display text-lg font-bold text-ink">Confirma</span>
          </div>

          <div className="rounded-2xl border border-line bg-card p-7 shadow-[0_8px_30px_rgba(23,37,31,0.08)]">
            <div className="mb-6 flex rounded-lg bg-pine-100/70 p-1">
              {(["register", "login"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => {
                    setMode(m);
                    setError(null);
                  }}
                  className={cx(
                    "flex-1 rounded-md py-2 text-sm font-semibold transition-all",
                    mode === m
                      ? "bg-card text-ink shadow-sm"
                      : "text-inksoft hover:text-ink"
                  )}
                >
                  {m === "register" ? "Créer un compte" : "Connexion"}
                </button>
              ))}
            </div>

            <h2 className="font-display text-2xl font-bold tracking-tight text-ink">
              {mode === "register" ? "Lancez votre organisation" : "Bon retour"}
            </h2>
            <p className="mt-1 mb-5 text-sm text-inksoft">
              {mode === "register"
                ? "Une organisation isolée est créée automatiquement pour vos données."
                : "Connectez-vous à votre espace de confirmation."}
            </p>

            <form onSubmit={submit} className="space-y-3.5">
              {mode === "register" && (
                <>
                  <input
                    className={inputCls}
                    placeholder="Votre nom"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                  <input
                    className={inputCls}
                    placeholder="Nom de la boutique (organisation)"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                  />
                </>
              )}
              <input
                className={inputCls}
                type="email"
                placeholder="Email professionnel"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <input
                className={inputCls}
                type="password"
                placeholder="Mot de passe (min. 6 caractères)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
              />
              {error && (
                <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-800">
                  <Icon name="alert" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {error}
                </div>
              )}
              <Button type="submit" size="lg" loading={busy} className="w-full">
                {mode === "register" ? "Créer mon compte" : "Se connecter"}
                <Icon name="arrowRight" className="h-4 w-4" />
              </Button>
            </form>

            <div className="my-5 flex items-center gap-3 text-[11px] font-semibold tracking-widest text-inksoft/70 uppercase">
              <span className="h-px flex-1 bg-line" />
              ou
              <span className="h-px flex-1 bg-line" />
            </div>

            <Button
              variant="outline"
              size="lg"
              icon="zap"
              className="w-full"
              loading={demoBusy}
              onClick={demo}
            >
              Explorer le compte démo
            </Button>
            <p className="mt-3 text-center font-mono text-[11px] text-inksoft">
              demo@confirma.app · demo1234
            </p>
          </div>

          <p className="mt-4 text-center text-[11px] text-inksoft">
            Prototype MVP — données stockées localement dans votre navigateur.
          </p>
        </div>
      </div>
    </div>
  );
}
