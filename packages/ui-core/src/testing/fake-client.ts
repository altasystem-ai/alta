// FakeAltaClient: a client that answers from a script instead of a server (docs/ui/DESIGN.md §8). The same scenarios
// drive the unit tests, the harness and the docs' live examples: an example never talks to a server. It is built
// over the real client (`clientOver`) with a fake transport, so the requests it sees are the ones the real client
// would send, secrets included: `requests` keeps them for the tests (never shown anywhere).
import type { PlanCard, SigninLive } from "../../../../core/runs/card";
import { SIGNIN_TOOLS } from "../../../../core/runs/signin";
import { BASE_MAC_PHASES, PKG_PHASES } from "../../../../core/runs/phases";
import { checkFix } from "../../../../core/steps/checks";
import { clientOver, RUN_GOING, SECRETS_COMING, TURNED_OFF, type AltaClient, type Plan, type RunView, type Target } from "../client";
import type { ProofResult } from "../flows/run";

type Reply = { status: number; json: unknown };
export interface Scenario {
  /** The card a plan answers (by executor for "Install it first"), or a refusal. */
  plan?: Reply | ((target: Target, n: number) => Reply);
  /** The answer to the agreement (default: the first view). */
  agree?: Reply | ((n: number) => Reply);
  /** The views a run goes through, one per read; the last one repeats. */
  views?: RunView[] | ((n: number, runId: string, c: { codes: number; sinceCode: number }) => RunView | Reply);
  /** The proof read after the run, one per read; the last one repeats. */
  /** What `proofOf` answers: the step's check as the server read it (its `fix`). */
  proofOf?: { status: ProofResult; fix?: { en: string; fr: string } };
  proofs?: ProofResult[];
  /** Whether a system dialog waits, one per read. */
  waiting?: boolean[];
  /** The view an undo answers. */
  undo?: RunView;
  /** A code typed in the page (POST /api/runs/input): accepted or not, one per send. */
  input?: boolean[];
  /** The answer to a chart's consent or answer (POST /api/charts/consent, /api/charts/answer); default: written. */
  chart?: Reply;
  /** The plan of a provider change after Ready (POST /api/charts/change/plan), and the agreement (POST /api/charts/change). */
  changePlan?: Reply;
  change?: Reply;
}

const L = (en: string, fr: string) => ({ en, fr });

/** "Prepare your Mac" (setup.base), as the real executor plans it. */
export const BASE_CARD: PlanCard = {
  title: L("Prepare your Mac", "Prépare ton Mac"),
  items: [
    { name: "Homebrew", what: L("installs the other tools", "installe les autres outils") },
    { name: "Git, Python 3.13", what: L("Alta's install", "l'installation d'Alta") },
    { name: "Node", what: L("for OpenClaw", "pour OpenClaw") },
    { name: L("Command line tools", "Outils en ligne de commande"), what: L("from Apple", "d'Apple"), done: true },
  ],
  duration: L("5 to 60 min", "5 à 60 min"),
  size: L("about 1 GB", "environ 1 Go"),
  body: L("Installs the tools the rest of the quest needs. macOS asks for your Mac password in its own window.", "Installe les outils dont le reste de la quête a besoin. macOS te demande le mot de passe de ton Mac dans sa propre fenêtre."),
  notice: L("macOS asks for your password in its own window. This page never sees it.", "macOS te demande ton mot de passe dans sa propre fenêtre. Cette page ne le voit jamais."),
  command: "bash ~/.local/share/alta/install-alta-os.sh --base",
  writes: [L("/opt/homebrew and the tools it installs", "/opt/homebrew et les outils qu'il installe")],
  undo: { how: "none", text: L("Homebrew stays: other programs may use it.", "Homebrew reste : d'autres programmes peuvent s'en servir.") },
  phases: BASE_MAC_PHASES.map(p => ({ ...p })),
  ways: ["page", "terminal"],
};

const plan = (executor: string, card: PlanCard, n = 1): Plan => ({ planId: `plan-${executor}-${n}`, executor, card });
const view = (id: string, state: RunView["state"], extra: Partial<RunView> = {}): RunView => ({ id, executor: "setup.base", state, ...extra });
/** A run going: its phase and percentage (none before it names one) and its last log line. */
const going = (id: string, percent: number, label: string, phase?: string): RunView =>
  view(id, "running", { ...(phase ? { progress: { phase, percent } } : {}), log: [{ at: "", msg: label }] });

/** A sign-in's card, as the server plans signin.cli for a tool and a kind. */
export function signinCard(tool = "claude", flow = "link-code"): PlanCard {
  const t = SIGNIN_TOOLS.find(x => x.id === tool) ?? SIGNIN_TOOLS[0];
  return {
    title: L(`Sign in to ${t.label.en}`, `Connecte-toi à ${t.label.fr}`),
    items: [{ name: t.product, what: L("signs in with its own command line", "se connecte avec sa propre ligne de commande") }],
    duration: L("2 min", "2 min"),
    signin: { tool: t.id, flow, label: t.label, product: t.product, hosts: [...(t.ways[flow as keyof typeof t.ways]?.hosts ?? [])] },
    ways: flow === "tool-browser" ? ["terminal"] : ["page", "terminal"],
  };
}
const LIVE: Record<string, Partial<SigninLive>> = {
  "link-code": { url: "https://claude.ai/oauth/authorize?code=true&client_id=demo&state=demo", host: "claude.ai" },
  "page-code": { url: "https://my.remarkable.com/device/desktop/connect", host: "my.remarkable.com", label: { en: "reMarkable", fr: "reMarkable" }, product: "rmapi" },
  "device-code": { url: "https://auth.openai.com/codex/device", host: "auth.openai.com", code: "K7QM-4XPD" },
  "email-link": { url: "https://signin.example.com/check-your-email", host: "signin.example.com" },
};
const sview = (id: string, flow: string, phase: SigninLive["phase"] | "none", extra: Partial<SigninLive> = {}): RunView =>
  ({ id, executor: "signin.cli", state: "running", ...(phase === "none" ? {} : { live: { flow, phase, label: L("Claude", "Claude"), product: "Claude Code", ...LIVE[flow], ...extra } }) });
/** A sign-in of one kind: it starts, waits (for a code when it takes one), checks, and ends well. */
function signinScenario(flow: string): Scenario {
  const tool = flow === "page-code" ? "rmapi" : flow === "device-code" || flow === "secret" ? "codex" : flow === "email-link" ? "practice" : "claude";
  return {
    plan: (t, n) => ({ status: 200, json: plan("signin.cli", signinCard(tool, ("args" in t && (t.args?.flow as string)) || flow), n) }),
    views: (n, id, c) => {
      if (n < 1) return sview(id, flow, flow === "secret" ? "checking" : flow === "tool-browser" ? "none" : "starting");
      if (flow === "page-code") {
        if (c.codes < 1) return sview(id, flow, "code");
        return c.sinceCode <= 2 ? sview(id, flow, "checking") : view(id, "ok", { result: { ok: true } });
      }
      if (flow === "link-code") {
        if (c.codes < 1) return sview(id, flow, n < 2 ? "link" : "code");
        return c.sinceCode <= 2 ? sview(id, flow, "checking") : view(id, "ok", { result: { ok: true } });
      }
      if (flow === "device-code") return n < 6 ? sview(id, flow, "device") : view(id, "ok", { result: { ok: true } });
      if (flow === "email-link") return n < 6 ? sview(id, flow, "email") : view(id, "ok", { result: { ok: true } });
      if (flow === "tool-browser") return n < 4 ? sview(id, flow, "none") : view(id, "ok", { result: { ok: true } });
      return n < 2 ? sview(id, flow, "checking") : view(id, "ok", { result: { ok: true } });
    },
    proofs: ["pass"],
  };
}

/** The scenarios of DESIGN.md §8 and PLAN.md P2. */
export const SCENARIOS: Record<string, Scenario> = {
  ok: {
    views: (n, id) => [going(id, 5, "Installing Apple's Command Line Tools", "clt"), going(id, 40, "Installing Git and Python 3.13", "brew"), going(id, 80, "Installing Node", "brew"), view(id, "ok", { progress: { phase: "engine", percent: 100 }, result: { ok: true }, undo: { how: "none", available: false } })][Math.min(n, 3)],
    proofs: ["pass"],
  },
  blocked: { plan: { status: 200, json: plan("setup.base", { ...BASE_CARD, blocked: L("Only 12 GB free on the disk: it needs 20 GB.", "Seulement 12 Go libres sur le disque : il en faut 20.") }) } },
  already: { plan: { status: 200, json: plan("setup.base", { ...BASE_CARD, already: true }) }, views: (_n, id) => view(id, "ok", { result: { ok: true } }), proofs: ["pass"] },
  missing: {
    plan: (t, n) => "executor" in t && t.executor === "pkg.install"
      ? { status: 200, json: plan("pkg.install", { title: L("Install Codex", "Installer Codex"), items: [{ name: "Codex", what: L("the ChatGPT command line", "la ligne de commande de ChatGPT") }], phases: PKG_PHASES.map(p => ({ ...p })), duration: L("1 min", "1 min"), size: L("about 60 MB", "environ 60 Mo") }, n) }
      : n === 1
        ? { status: 200, json: plan("signin.cli", { title: L("Sign in to ChatGPT (Codex)", "Connecte-toi à ChatGPT (Codex)"), missing: { executor: "pkg.install", args: { pkg: "codex" }, text: L("Codex is not installed.", "Codex n'est pas installé.") } }, n) }
        : { status: 200, json: plan("signin.cli", { title: L("Sign in to ChatGPT (Codex)", "Connecte-toi à ChatGPT (Codex)") }, n) },
    views: (n, id) => (n < 2 ? going(id, 50, "Installing Codex", "install") : view(id, "ok", { result: { ok: true } })),
    proofs: ["pass"],
  },
  fail: {
    views: (n, id) => [going(id, 20, "Installing Homebrew", "brew"), view(id, "failed", {
      log: [{ at: "", msg: "==> Installing Homebrew" }, { at: "", msg: "FAIL Homebrew could not install node: the download stopped." }],
      result: { ok: false, fails: [{ text: "Homebrew could not install node: the download stopped. Check the network, then run this command again." }, { text: "Node is missing: OpenClaw cannot start without it." }] },
    })][Math.min(n, 1)],
  },
  cancel: { views: (n, id) => going(id, Math.min(90, 10 + n * 10), "Installing Homebrew", "brew") },
  undo: {
    views: (n, id) => (n < 1 ? going(id, 50, "Turning it on") : view(id, "ok", { result: { ok: true }, undo: { how: "auto", available: true } })),
    proofs: ["pass"],
    undo: { id: "undo-1", executor: "setup.base", state: "ok", result: { ok: true } },
  },
  job: {
    views: (n, id) => (n < 1 ? going(id, 5, "Starting the install", "preflight") : n < 4 ? view(id, "ok", { result: { ok: true, job: "job-1", running: true }, progress: { phase: n < 2 ? "clt" : "brew", percent: 20 * n } }) : view(id, "ok", { result: { ok: true, job: "job-1", running: false } })),
    proofs: ["pass"],
  },
  "job-failed": {
    views: (n, id) => (n < 2 ? view(id, "ok", { result: { ok: true, job: "job-1", running: true } }) : view(id, "failed", { result: { ok: false, job: "job-1", fails: [{ text: "Only 12 GB free on the disk, 20 GB needed." }] } })),
  },
  "job-lost": {
    views: (n, id) => (n < 2 ? view(id, "ok", { result: { ok: true, job: "job-1", running: true } }) : { status: 404, json: { error: "unknown run" } }),
    proofs: ["pass"],
  },
  window: {
    views: (n, id) => (n < 3 ? view(id, "running", { result: { window: "w1", windowOpen: true } }) : view(id, "ok", { result: { ok: true, window: "w1", windowOpen: false } })),
    proofs: ["pass"],
  },
  dialog: {
    views: (n, id) => (n < 8 ? going(id, 30, "Waiting for the system") : view(id, "ok", { result: { ok: true } })),
    waiting: [true, true, false],
    proofs: ["pass"],
  },
  // Sign-ins (signin.cli), one per kind, as server/exec/signin-cli.mjs shows them live.
  "signin-link": signinScenario("link-code"),
  "signin-link-wrong": { ...signinScenario("link-code"), input: [false, true] },
  "signin-page": signinScenario("page-code"),
  "signin-device": signinScenario("device-code"),
  "signin-email": signinScenario("email-link"),
  "signin-secret": signinScenario("secret"),
  "signin-tool": signinScenario("tool-browser"),
  /** Waits on its link for ever: the page's clock expires it. */
  "signin-expire": { ...signinScenario("link-code"), views: (n, id) => sview(id, "link-code", n < 1 ? "starting" : "code") },
  "old-server": { plan: { status: 404, json: { error: "not in this version" } } },
  /** Its owner started the server without the action's capability. */
  "turned-off": { plan: { status: 403, json: { error: TURNED_OFF, cap: "setup", flag: "--allow-setup" } } },
  "secrets-old": { agree: { status: 400, json: { error: SECRETS_COMING } } },
  /** Another action goes first: refused twice, then its turn comes. */
  busy: { agree: n => (n < 3 ? { status: 409, json: { error: RUN_GOING, run: "run-0", target: "programs", executor: "pkg.install", title: L("Install the voice", "Installer la voix") } } : { status: 200, json: view("run-3", "ok", { result: { ok: true } }) }), proofs: ["pass"] },
  expired: { agree: n => (n === 1 ? { status: 410, json: { error: "plan expired" } } : { status: 200, json: going("run-2", 0, "Starting") }), views: (n, id) => (n < 1 ? going(id, 50, "Working") : view(id, "ok", { result: { ok: true } })), proofs: ["pass"] },
  "proof-late": { views: (_n, id) => view(id, "ok", { result: { ok: true } }), proofs: ["fail"] },
  /** A check step that does not pass, and says what to do (core/steps/checks.ts checkFix). */
  "proof-fix": { proofs: ["fail"], proofOf: { status: "fail", fix: checkFix({ type: "skill", name: "mail-calendar" }, { status: "fail", detail: "skill mail-calendar not installed" }) } },
};

export interface FakeClient extends AltaClient {
  /** Every request as the real client built it: method, path, parsed body. For tests only. */
  readonly requests: { method: string; path: string; body?: any }[];
  prove(t: Target): Promise<ProofResult>;
}

/** A client that plays a scenario (by name or given). `page` is the page's address for the secret rule; `pauseMs`, the wait before a busy place is asked again. */
export function createFakeClient(scenario: string | Scenario = "ok", o: { page?: string; card?: PlanCard; executor?: string; pauseMs?: number } = {}): FakeClient {
  const sc: Scenario = typeof scenario === "string" ? SCENARIOS[scenario] ?? SCENARIOS.ok : scenario;
  const requests: FakeClient["requests"] = [];
  const count: Record<string, number> = {};
  const n = (k: string) => (count[k] = (count[k] ?? 0) + 1);
  let runSeq = 0;
  /** Codes the scenario took (POST /api/runs/input answered yes): a sign-in's run moves on after one. */
  let accepted = 0;
  const codeRead: Record<string, number> = {};
  const reads: Record<string, number> = {};
  const executor = o.executor ?? "setup.base";
  const viewOf = (id: string): RunView | Reply => {
    const i = reads[id] = (reads[id] ?? -1) + 1;
    const v = typeof sc.views === "function" ? sc.views(i, id, { codes: accepted, sinceCode: i - (codeRead[id] ?? i) }) : sc.views?.[Math.min(i, sc.views.length - 1)] ?? view(id, "ok", { result: { ok: true } });
    return v;
  };
  const asReply = (v: RunView | Reply): Reply => ("status" in v && "json" in v ? v : { status: 200, json: v });
  const transport = async (path: string, init: { method: string; body?: string }): Promise<Reply> => {
    const body = init.body ? JSON.parse(init.body) : undefined;
    requests.push({ method: init.method, path, ...(body !== undefined ? { body } : {}) });
    await Promise.resolve();
    if (path === "/api/runs/plan") {
      const k = n("plan");
      if (typeof sc.plan === "function") return sc.plan(body as Target, k);
      return sc.plan ?? { status: 200, json: plan(executor, o.card ?? BASE_CARD, k) };
    }
    if (path === "/api/runs/run") {
      const k = n("agree");
      const a = typeof sc.agree === "function" ? sc.agree(k) : sc.agree;
      if (a && a.status !== 200) return a;
      const id = `run-${++runSeq}`;
      if (a) return a;
      return asReply(viewOf(id));
    }
    if (path.startsWith("/api/runs/") && init.method === "GET" && !["/api/runs/waiting"].includes(path)) {
      const id = decodeURIComponent(path.slice("/api/runs/".length));
      return asReply(viewOf(id));
    }
    if (path === "/api/runs/cancel") { reads[body.id] = 1e6; return { status: 200, json: { ok: true } }; }
    if (path === "/api/runs/undo") return { status: 200, json: sc.undo ?? { id: "undo-1", executor, state: "ok", result: { ok: true } } };
    if (path === "/api/runs/waiting") { const k = n("waiting") - 1; return { status: 200, json: { waiting: sc.waiting?.[Math.min(k, sc.waiting.length - 1)] ? { app: "Installer" } : null } }; }
    if (path === "/api/runs/waiting/show") return { status: 200, json: { shown: true } };
    if (path === "/api/runs/input") { const k = n("input") - 1; const ok = sc.input?.[Math.min(k, (sc.input?.length ?? 1) - 1)] ?? true; if (ok) { accepted++; codeRead[body.id] = reads[body.id] ?? 0; } return { status: 200, json: { accepted: ok } }; }
    if (path === "/api/runs/direct") return asReply(viewOf(`direct-${++runSeq}`));
    if (path === "/api/runs") return { status: 200, json: { executors: [] } };
    if (path === "/api/charts/consent" || path === "/api/charts/answer") return sc.chart ?? { status: 200, json: { ok: true, chart: body?.id, revision: 1, written: true } };
    if (path === "/api/charts/change/plan") return sc.changePlan ?? { status: 200, json: { chart: body?.id, need: body?.need, provider: body?.provider, from: { revision: 1 }, to: { revision: 2, bindings: { [body?.need]: body?.provider } }, plan: { line: L("It changes", "Il change"), steps: [], widens: [], services: [] } } };
    if (path === "/api/charts/change") return sc.change ?? { status: 200, json: { ok: true, chart: body?.id, revision: 2, written: true, from: body?.revision } };
    return { status: 200, json: {} };
  };
  // A cancelled run reads as cancelled from then on.
  const wrapped = async (path: string, init: { method: string; body?: string }) => {
    const id = path.startsWith("/api/runs/") && init.method === "GET" ? decodeURIComponent(path.slice(10)) : "";
    if (id && reads[id] >= 1e6) { requests.push({ method: init.method, path }); return { status: 200, json: view(id, "cancelled") }; }
    return transport(path, init);
  };
  const client = clientOver(wrapped as never, { pause: () => (o.pauseMs ? new Promise(r => setTimeout(r, o.pauseMs)) : Promise.resolve()), token: () => "fake-token", page: () => o.page ?? (typeof location !== "undefined" ? location.href : "http://127.0.0.1/") });
  let proofs = 0;
  return Object.assign(client, {
    requests,
    async prove() { const list = sc.proofs ?? ["pass"]; return list[Math.min(proofs++, list.length - 1)]; },
    async proofOf() { return sc.proofOf; },
  });
}

/** Cancel reads: a run whose read count is pushed past every scenario reads as cancelled. */
export const SCENARIO_NAMES = Object.keys(SCENARIOS);

// The System view's demo source (provisional, as the view is).
export { DEMO_CATALOG, DEMO_SYSTEM, demoBindingPlan, systemDemo } from "./system-demo";

// The Flows console's demo source (hand-made until the API's demo file lands).
export { DEMO_FLOWS, flowsDemo, runSummary } from "./flows-demo";
export { DEMO_DECISIONS, DEMO_KNOWLEDGE, DEMO_PROJECTS, DEMO_SPACE, DEMO_THREADS, spacesDemo } from "./spaces-demo";
export { knowledgeDemo } from "./spaces-knowledge-demo";
export { decisionsDemo } from "./spaces-decisions-demo";
export { spacesThreadsDemo } from "./spaces-threads-demo";
export { DEMO_SESSIONS, sessionsDemo } from "./sessions-demo";
export type { SessionsDemoOptions } from "./sessions-demo";
export { activityDemo } from "./activity-demo";
export { skillsDemo } from "./skills-demo";
export { spaceCatalogDemo, spaceCatalogOf } from "./spaces-add-demo";
export type { FlowsDemoOptions } from "./flows-demo";
export { DEMO_DASHBOARDS, dashboardsDemo } from "./dashboards-demo";
export { memoryDemo } from "./memory-demo";
export { DEMO_AUTOMATIONS, automationsDemo } from "./automations-demo";
