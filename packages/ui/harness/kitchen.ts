// The kitchen sink: every component of the library in its main states, one section per component. `?page=kitchen`
// shows them all (`&only=plan-card` one section); `?c=<component>&state=<label>` mounts one cell alone (the specs).
import { createRunStore } from "../../ui-core/src/index";
import { createFakeClient } from "../../ui-core/src/testing/fake-client";
import type { Params } from "./fixtures";
import { h } from "./dom";
import { fixed, runStates } from "./samples";
import { BIG_MAC, MIND, SMALL_MAC, UNMEASURED } from "./wake";
import type { Host } from "../../../core/platform/platform";
import { signinCells } from "./signin";
import { WAKE_UNLOCKS, wakeChain } from "./quest";
import { journeyCells } from "./journey";
import { systemCells } from "./system";

export interface Cell { label: string; make(p: Params): HTMLElement; wide?: boolean }
export interface Section { name: string; tag: string; lead: [string, string]; cells(p: Params): Cell[] }

const fr = (p: Params, en: string, frs: string) => (p.lang === "fr" ? frs : en);
/** An element drawing a still state of the run flow. */
function drawn(tag: string, state: string, p: Params, attrs: Record<string, string> = {}) {
  const e = h(tag, attrs) as HTMLElement & { store?: unknown };
  e.store = fixed(runStates(p.lang)[state]);
  return e;
}

export const SECTIONS: Section[] = [
  {
    name: "plan-card", tag: "alta-plan-card",
    lead: ["What a run would do, before anything is written: the list, the cost, the action.", "Ce qu'une action ferait, avant que rien ne soit écrit : la liste, le coût, l'action."],
    cells: p => [
      ...["planned", "planning", "already", "blocked", "missing", "stale", "plan-error", "unavailable", "off"].map(s => ({ label: s === "plan-error" ? "error" : s, make: () => drawn("alta-plan-card", s, p) })),
      { label: "details open", make: () => drawn("alta-plan-card", "planned", p, { details: "open" }) },
    ],
  },
  {
    name: "agreement", tag: "alta-agreement",
    lead: ["The owner's yes. One action, named by what it does.", "Le oui du propriétaire. Une action, nommée par ce qu'elle fait."],
    cells: p => [
      { label: "ready", make: () => drawn("alta-agreement", "planned", p, { decline: "" }) },
      { label: "invalid", make: () => drawn("alta-agreement", "planned", p, { invalid: "" }) },
      { label: "agreeing", make: () => drawn("alta-agreement", "agreeing", p) },
      { label: "refused", make: () => drawn("alta-agreement", "refused", p) },
      { label: "declined", make: () => drawn("alta-agreement", "declined", p) },
      {
        label: "consent", wide: true, make: () => {
          const a = h("alta-agreement", { mode: "consent" }) as HTMLElement & { asks?: unknown };
          a.asks = [
            { kind: "capability", name: { en: "Install programs", fr: "Installer des programmes" }, why: { en: "Homebrew, Node and Python go on this Mac.", fr: "Homebrew, Node et Python vont sur ce Mac." } },
            { kind: "permission", name: { en: "Read and write ~/Daemon", fr: "Lire et écrire ~/Daemon" }, why: { en: "Where its memory lives.", fr: "Là où vit sa mémoire." } },
            { kind: "signin", name: "ChatGPT", why: { en: "Its mind: the model it thinks with.", fr: "Son esprit : le modèle avec lequel il pense." } },
            { kind: "service", name: { en: "A service that starts with the Mac", fr: "Un service qui démarre avec le Mac" }, new: true },
          ];
          return a;
        },
      },
    ],
  },
  {
    name: "run-progress", tag: "alta-run-progress",
    lead: ["A run going, then how it ended. Never green by itself: the proof decides.", "Une action en cours, puis comment elle a fini. Jamais verte d'elle-même : la preuve décide."],
    cells: p => ["starting", "running", "running-unknown", "waiting-window", "waiting-dialog", "job", "proving", "done", "failed", "cancelled", "lost"]
      .map(s => ({ label: s, make: () => drawn("alta-run-progress", s, p, { what: fr(p, "the install", "l'installation") }) })),
  },
  {
    name: "proof-badge", tag: "alta-proof-badge",
    lead: ["Whether a thing is proven, and by what.", "Si une chose est prouvée, et par quoi."],
    cells: () => ["pass", "checking", "unread", "word", "fail", "late", "unverifiable"].map(s => ({
      label: s, make: () => { const e = h("alta-proof-badge", { result: s, recheck: "", "proof-role": "installed" }); return e; },
    })),
  },
  {
    name: "condition", tag: "alta-condition",
    lead: ["The one state word of a part, with its reason. Always a word, never only a colour.", "Le mot d'état d'une partie, avec sa raison. Toujours un mot, jamais seulement une couleur."],
    cells: () => [
      ...([["ready", ""], ["running", ""], ["planned", ""], ["needs-input", "SigninFirst"], ["blocked", "ResourcesShort"], ["drifted", "ProofFails"], ["repairing", ""], ["failed", "ApplyFailed"], ["unsupported", "OsNotListed"], ["unknown", ""]] as const)
        .map(([st, r]) => ({ label: `line · ${st}`, make: () => h("alta-condition", { state: st, size: "line", ...(r ? { reason: r } : {}), ...(st === "failed" ? { action: "retry" } : st === "drifted" ? { action: "open-repair" } : {}) }) })),
      { label: "tags", make: () => h("div", { class: "hRow" }, ...["Ready", "Running", "NeedsInput", "Blocked", "Failed"].map(st => h("alta-condition", { state: st, size: "tag" }))) },
      { label: "dots", make: () => h("div", { class: "hRow" }, ...["Ready", "Running", "Planned", "Blocked", "Drifted", "Failed"].map(st => h("alta-condition", { state: st, size: "dot", subject: "OpenClaw" }))) },
    ],
  },
  {
    name: "secret-field", tag: "alta-secret-field",
    lead: ["The only place a secret is typed. The page cannot read it; it goes once, to your own server.", "Le seul endroit où l'on tape un secret. La page ne peut pas le lire ; il part une fois, vers ton propre serveur."],
    cells: p => [
      { label: "empty", make: () => h("alta-secret-field", { label: fr(p, "Telegram bot token", "Jeton du bot Telegram"), required: "" }) },
      { label: "filled", make: () => typed(h("alta-secret-field", { label: fr(p, "Telegram bot token", "Jeton du bot Telegram"), reveal: "" })) },
      { label: "invalid", make: () => { const e = h("alta-secret-field", { label: fr(p, "Your key", "Ta clé"), required: "" }) as HTMLElement & { check?(): boolean }; queueMicrotask(() => e.check?.()); return e; } },
      { label: "unavailable", make: () => h("alta-secret-field", { label: fr(p, "Your key", "Ta clé"), unavailable: "" }) },
    ],
  },
  {
    name: "choice-group", tag: "alta-choice-group",
    lead: ["One answer among a few. What this machine cannot take stays visible, with its reason.", "Une réponse parmi quelques-unes. Ce que cette machine ne peut pas prendre reste visible, avec sa raison."],
    cells: p => [
      { label: "idle · 8 GB Mac", wide: true, make: () => choices(p, SMALL_MAC) },
      { label: "picked · big Mac", wide: true, make: () => choices(p, BIG_MAC, "local") },
      { label: "locked", wide: true, make: () => choices(p, SMALL_MAC, "claude", true) },
    ],
  },
  {
    name: "choice-many", tag: "alta-choice-group",
    lead: ["Any number of answers, none included: boxes and one button. What this machine cannot take stays visible, with its reason.", "Autant de réponses que voulu, aucune comprise : des cases et un bouton. Ce que cette machine ne peut pas prendre reste visible, avec sa raison."],
    cells: p => [
      { label: "none · 8 GB Mac", wide: true, make: () => many(p, SMALL_MAC) },
      { label: "two ticked · big Mac", wide: true, make: () => many(p, BIG_MAC, ["notes", "voice"]) },
      { label: "locked", wide: true, make: () => many(p, BIG_MAC, ["notes"], true) },
    ],
  },
  {
    name: "resource-gate", tag: "alta-resource-gate",
    lead: ["What a choice needs of the machine, against what was measured. Unmeasured is never refused.", "Ce qu'un choix demande à la machine, face à ce qui a été mesuré. Non mesuré n'est jamais refusé."],
    cells: () => [
      { label: "short", make: () => gateEl(SMALL_MAC) },
      { label: "ok", make: () => gateEl(BIG_MAC) },
      { label: "unmeasured", make: () => gateEl(UNMEASURED) },
      { label: "chips · short", make: () => gateEl(SMALL_MAC, "chips") },
    ],
  },
  {
    name: "values-form", tag: "alta-values-form",
    lead: ["What you choose before a step acts. The rules are the core's, said in plain words.", "Ce que tu choisis avant qu'une étape agisse. Les règles sont celles du cœur, dites simplement."],
    cells: p => [
      { label: "pristine", make: () => form(p) },
      { label: "invalid", make: () => { const f = form(p, { name: "", folder: "Documents/../x", port: 99999 }) as HTMLElement & { check?(): boolean }; queueMicrotask(() => f.check?.()); return f; } },
      { label: "prefilled", make: () => form(p, undefined, { "answers.daemon.name": "Ada" }) },
    ],
  },
  {
    name: "signin", tag: "alta-signin",
    lead: ["Connects an account in the way its kind needs, and ends on a proof. The link is shown only for the tool's own hosts.", "Connecte un compte de la façon que son type demande, et finit sur une preuve. Le lien ne s'affiche que pour les adresses de l'outil."],
    cells: p => signinCells(p).map(c => ({ ...c, wide: false })),
  },
  {
    name: "step-chain", tag: "alta-step-chain",
    lead: ["A quest's steps: done ones folded, the current one open with what it needs, the next ones outlined.", "Les étapes d'une quête : celles faites repliées, l'actuelle ouverte avec ce qu'il lui faut, les suivantes en creux."],
    cells: () => [
      { label: "the consent", make: () => wakeChain({ done: ["film"] }) },
      { label: "prepare your Mac", make: () => wakeChain({ done: ["film", "consent"] }) },
      { label: "choose its mind", make: () => wakeChain({ done: ["film", "consent", "part-base", "part-machine"] }) },
      { label: "sign in", make: () => wakeChain({ done: ["film", "consent", "part-base", "part-machine", "need-mind"] }) },
      { label: "complete", make: () => wakeChain({ done: ["film", "consent", "part-base", "part-machine", "need-mind", "signin-need-claude", "part-bind-need-mind", "part-mind", "value-name", "part-main"] }) },
    ],
  },
  {
    name: "journey", tag: "alta-journey",
    lead: ["The steps of a guide outside the game: done, now, to do, not needed here.", "Les étapes d'un guide hors du jeu : faites, maintenant, à faire, pas utiles ici."],
    cells: p => journeyCells(p),
  },
  {
    name: "narrator-line", tag: "alta-narrator-line",
    lead: ["One line said by the guide: why this step, what just happened.", "Une ligne dite par le guide : pourquoi cette étape, ce qui vient de se passer."],
    cells: p => [
      { label: "said", make: () => narrator(p, "First, I get this machine ready.", "D'abord, je prépare cette machine.") },
      { label: "good", make: () => narrator(p, "Ollama had stopped. I restarted it.", "Ollama s'était arrêté. Je l'ai relancé.", "good") },
      { label: "warn", make: () => narrator(p, "Only 12 GB free: I need 20 to go on.", "Seulement 12 Go libres : il m'en faut 20 pour continuer.", "warn") },
    ],
  },
  {
    name: "unlock-tags", tag: "alta-unlock-tags",
    lead: ["What finishing this gives. Locked is said in words, not by colour alone.", "Ce que finir ceci donne. Verrouillé se dit en mots, pas seulement en couleur."],
    cells: () => [
      { label: "locked", make: () => tags(WAKE_UNLOCKS) },
      { label: "partial", make: () => tags(WAKE_UNLOCKS.map((t, i) => ({ ...t, unlocked: i === 0 }))) },
      { label: "unlocked · max 2", make: () => tags(WAKE_UNLOCKS.map(t => ({ ...t, unlocked: true })), "2") },
    ],
  },
  {
    name: "achievement-toast", tag: "alta-achievement-toast",
    lead: ["A proof that turned green, said shortly. Never an alert, never takes the focus.", "Une preuve devenue verte, dite brièvement. Jamais une alerte, ne prend jamais le focus."],
    cells: p => [
      { label: "proof", make: () => toast(fr(p, "Proven by the machine", "Prouvé par la machine"), fr(p, "Prepare your Mac", "Prépare ton Mac"), "proof") },
      { label: "quest", make: () => toast(fr(p, "Quest complete", "Quête terminée"), fr(p, "Wake your Daemon · +150 XP", "Réveille ton Daemon · +150 XP"), "quest") },
    ],
  },
  {
    name: "system-list", tag: "alta-system-list",
    lead: ["What runs on this machine (provisional): tabs by kind, rows grouped, one drawer on a click (?page=system).", "Ce qui tourne sur cette machine (provisoire) : onglets par type, lignes groupées, un tiroir au clic (?page=system)."],
    cells: p => systemCells(p),
  },
];

function narrator(p: Params, en: string, frs: string, tone?: string): HTMLElement {
  const n = h("alta-narrator-line", { ...(tone ? { tone } : {}), typing: "off", speaker: "Daemon" }) as HTMLElement & { line?: unknown };
  n.line = { en, fr: frs };
  void p;
  return n;
}
function tags(items: unknown, max?: string): HTMLElement {
  const t = h("alta-unlock-tags", max ? { max } : {}) as HTMLElement & { items?: unknown };
  t.items = items;
  return t;
}
function toast(heading: string, text: string, kind: string): HTMLElement {
  return h("alta-achievement-toast", { heading, text, kind, duration: "0", open: "" });
}

/** Types into a secret field the way a person does (the harness only: the page has no other way in). */
function typed(e: HTMLElement): HTMLElement {
  setTimeout(() => { e.focus(); document.execCommand("insertText", false, "4839201:AAE-not-a-real-token"); (document.activeElement as HTMLElement | null)?.blur(); }, 0);
  return e;
}
function choices(p: Params, host: Host, value?: string, locked = false): HTMLElement {
  const g = h("alta-choice-group", { label: fr(p, "Choose its mind", "Choisis son esprit"), columns: "3", ...(value ? { value } : {}), ...(locked ? { locked: "" } : {}) }) as HTMLElement & { choices?: unknown; host?: Host };
  g.choices = MIND; g.host = host;
  return g;
}
/** The charts a system chart suggests, as its step `options` offers them (alta-chart §15): the voice needs 16 GB. */
const SUGGESTED = [
  { id: "notes", label: { en: "Notes summaries", fr: "Résumés des notes" }, hint: { en: "A summary of the day's notes, every evening.", fr: "Un résumé des notes du jour, chaque soir." } },
  { id: "voice", label: { en: "Local voice", fr: "Voix locale" }, hint: { en: "Voice notes transcribed on this machine.", fr: "Les notes vocales transcrites sur cette machine." }, resources: { memory: "16Gi" } },
  { id: "import", label: { en: "Memory import", fr: "Import de mémoire" }, hint: { en: "An export of another assistant, read into the memory.", fr: "L'export d'un autre assistant, lu dans la mémoire." } },
];
function many(p: Params, host: Host, picked: string[] = [], locked = false): HTMLElement {
  const g = h("alta-choice-group", { many: "", label: fr(p, "Add more now?", "En ajouter maintenant ?"), columns: "3", ...(locked ? { locked: "" } : {}) }) as HTMLElement & { choices?: unknown; host?: Host; picked?: string[] };
  g.choices = SUGGESTED; g.host = host; g.picked = picked;
  return g;
}
function gateEl(host: Host, as = "sentence"): HTMLElement {
  const g = h("alta-resource-gate", { as }) as HTMLElement & { resources?: unknown; host?: Host };
  g.resources = MIND.find(c => c.id === "local")!.resources; g.host = host;
  return g;
}
/** A step that asks before it acts: a name, an e-mail, a folder, a port, a yes/no, a choice, a token. */
function form(p: Params, values?: Record<string, unknown>, answers: Record<string, string> = {}): HTMLElement {
  const f = h("alta-values-form", {}) as HTMLElement & { schema?: unknown; values?: unknown; answers?: unknown; host?: Host };
  f.host = SMALL_MAC;
  f.answers = answers;
  f.schema = [
    { id: "name", kind: "text", label: { en: "Its name", fr: "Son nom" }, hint: { en: "Two to twenty letters.", fr: "De deux à vingt lettres." }, min: 2, max: 20, from: "answers.daemon.name" },
    { id: "email", kind: "email", label: { en: "Your e-mail, for its reports", fr: "Ton e-mail, pour ses rapports" }, required: false },
    { id: "folder", kind: "path", label: { en: "Where its memory lives", fr: "Là où vit sa mémoire" }, default: "~/Daemon" },
    { id: "port", kind: "number", label: { en: "Port", fr: "Port" }, min: 1024, max: 65535, default: 18789 },
    { id: "start", kind: "boolean", label: { en: "Start it with the Mac", fr: "Le lancer avec le Mac" }, default: true },
    { id: "token", kind: "secret", label: { en: "Telegram bot token", fr: "Jeton du bot Telegram" }, hint: { en: "From @BotFather. Goes only to your own server.", fr: "Donné par @BotFather. Va seulement à ton propre serveur." } },
  ];
  if (values) f.values = values;
  return f;
}

/** A whole step played live with the fake client: plan card, progress and proof drawing one store. */
export function liveStep(p: Params): HTMLElement {
  const client = createFakeClient(p.q.get("scenario") ?? "ok");
  const store = createRunStore({ client, target: { quest: "core.wake", step: "part-base" }, auto: true });
  const wrap = h("div", { class: "hStep", "data-test": "step" });
  const card = h("alta-plan-card", { "no-title": "" }) as HTMLElement & { store?: unknown };
  const progress = h("alta-run-progress", { what: fr(p, "the install", "l'installation") }) as HTMLElement & { store?: unknown };
  const proof = h("alta-proof-badge", { "proof-role": "installed", recheck: "" }) as HTMLElement & { store?: unknown };
  card.store = store; progress.store = store; proof.store = store;
  const title = h("h3", { class: "hStepTitle" }, fr(p, "Prepare your Mac", "Prépare ton Mac"));
  wrap.append(title, card, progress, proof);
  (window as unknown as { __store: unknown }).__store = store;
  (window as unknown as { __client: unknown }).__client = client;
  return wrap;
}

/**
 * A step with a secret argument, played live: a Telegram token typed in the page, handed to the client by the
 * agreement. `?c=secret-step&page-url=http://192.168.1.5/` gives the client another page address (refused);
 * `&terminal` offers the tool's own window as the other way.
 */
export function secretStep(p: Params): HTMLElement {
  const client = createFakeClient("ok", { page: p.q.get("page-url") ?? undefined, card: {
    title: { en: "Connect Telegram", fr: "Branche Telegram" },
    items: [{ name: "Telegram", what: { en: "your Daemon answers there", fr: "ton Daemon y répond" } }],
    duration: { en: "1 min", fr: "1 min" }, ways: p.q.has("terminal") ? ["page", "terminal"] : ["page"],
  }, executor: "openclaw.channel" });
  const store = createRunStore({ client, target: { executor: "openclaw.channel", args: { channel: "telegram" } }, auto: true });
  const field = h("alta-secret-field", { label: fr(p, "Telegram bot token", "Jeton du bot Telegram"), required: "", reveal: "" });
  const agreement = h("alta-agreement", { "data-slot": "actions", verb: "turn-on" }) as HTMLElement & { secrets?: unknown };
  agreement.secrets = { telegram_token: field };
  const card = h("alta-plan-card", {}, agreement) as HTMLElement & { store?: unknown };
  card.store = store;
  const run = h("alta-run-progress", {}) as HTMLElement & { store?: unknown };
  run.store = store;
  const wrap = h("div", { class: "hStep" }, field, card, run);
  Object.assign(window as object, { __store: store, __client: client });
  return wrap;
}
