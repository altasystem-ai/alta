// AltaClient: the client of the owner's server, over the routes that exist (docs/ui/DESIGN.md §8). The token goes in
// the `X-Alta-Token` header as client/app/api.ts does; `fetch` is a constructor argument (the test seam), never a
// global. The library adds no route: anything it shows is something the server already answers.
//
// Secrets: `agree()` and `sendInput()` take secret *fields* (handles), never strings. The value is taken from the
// field and the field cleared in the same tick (`checkSecrets()`, asked before an agreement, leaves it typed), put in the JSON body of that one request, and nowhere else. A secret
// is never sent to another origin, nor over plain HTTP off loopback (error `secret-origin`, nothing sent). Errors are
// built from the status and the server's `error` word only, never from the request.
import type { ReleaseRecord } from "../../../core/charts/catalog";
import type { PlanCard, RunProgress, SigninLive } from "../../../core/runs/card";
import { copySecret, isSecretHandle, safeSecretTarget, takeSecret } from "./secret";
import type { Text } from "./model";

/** What is in the way of an action agreed to: the run going, and the title of its card when it has one. */
export interface Holder { run?: string; executor?: string; title?: Text }
/** The server's `error` word when a run going holds what another needs (docs/standards/runs-routes-checks.md "Locks"). */
export const RUN_GOING = "a run is already going";
/** How often an action agreed to asks for its turn again. */
export const TURN_MS = 2000;

export type Method = "GET" | "POST";
/** One request and its answer, as the library needs it. A test gives its own. */
export type Transport = (path: string, init: { method: Method; body?: string; headers: Record<string, string> }) => Promise<{ status: number; json: unknown }>;

/** A plan as POST /api/runs/plan answers it. */
export interface Plan { planId: string; executor: string; card: PlanCard; secretIds?: string[]; saves?: Record<string, string> }

/**
 * What POST /api/runs/secrets/check says of one secret: accepted by its service, refused (`why`: `shape`, not the form
 * of what is asked, `looks` naming what it is instead; `scope`, a right is missing), the service not reached, or not
 * checked. An accepted one may say where it belongs (a Slack app, its workspace, its bot): never the value.
 */
export interface SecretChecked {
  answer: "accepted" | "refused" | "unreachable" | "unchecked";
  why?: string; looks?: string; app?: string; team?: { id: string; name: string }; bot?: string;
  /** The persons to choose from, for a service that does not say who owns the app (Slack); `more`: not all of them. */
  people?: { id: string; name: string }[]; more?: boolean;
}

export type RunState = "running" | "ok" | "failed" | "cancelled";
/** A run as GET /api/runs/:id answers it (server/runs/engine.mjs). */
export interface RunView {
  id: string; executor: string; state: RunState;
  /** When it started (ISO); the page says how long it has been going. */
  startedAt?: string; endedAt?: string;
  log?: { at: string; msg: string }[];
  /** Where it is: the phase of the card going and the percentage of the whole run (core/runs/card.ts). */
  progress?: RunProgress;
  live?: SigninLive;
  result?: {
    ok?: boolean; opened?: boolean; running?: boolean; command?: string; signedIn?: boolean; way?: string;
    job?: string; window?: string; windowOpen?: boolean; error?: string; said?: unknown; pass?: boolean;
    /** False when the run stopped before it changed anything on the machine (said as "Nothing was changed."). */
    changed?: boolean;
    fails?: { kind?: string; where?: string; text?: string }[];
    steps?: { kind?: string; where?: string; text?: string }[];
    needs?: { key?: string; question?: string; text?: unknown; human?: string; signin?: string; settle?: Settle[] }[];
  };
  undo?: { how: string; available: boolean; by?: string };
}
export interface ExecutorRow { id: string; on?: boolean; [k: string]: unknown }

/** What a plan is asked for: a quest step (the server resolves its arguments) or an executor with its arguments. */
/** One way a person settles what stopped a run: a need of the chart answered otherwise, or the same step run with more arguments. */
export interface Settle { label: { en: string; fr: string }; need?: string; args?: Record<string, unknown> }
export type Target = { quest: string; step: string; values?: Record<string, unknown>; /** What the person chose to settle what stopped the step (`Settle.args`). */ settle?: Record<string, unknown> } | { executor: string; args?: Record<string, unknown> };

export class AltaError extends Error {
  readonly status: number;
  /** The server's `error` word, or a word of the client: `network`, `secret-origin`, `secret-missing`. */
  readonly code: string;
  readonly problems?: string[];
  /** The server's `reason` word, when it gives one (a 404 of GET /api/system: `NoTarget`, `NoDocument`). */
  readonly reason?: string;
  /** The run going that holds what this one needs (a 409 of an agreement). */
  readonly run?: string;
  /** The instances that still use what was asked to be removed (`reason: "InUse"`): `<space or machine>/<chart>[@<project>]`. */
  readonly usedBy?: string[];
  /** What holds the place of an action refused with RUN_GOING. */
  readonly holder?: Holder;
  constructor(status: number, code: string, problems?: string[], reason?: string, run?: string, usedBy?: string[], holder?: Holder) {
    super(`${status ? status + " " : ""}${code}`);
    this.name = "AltaError";
    this.status = status; this.code = code;
    if (problems) this.problems = problems;
    if (reason) this.reason = reason;
    if (run) this.run = run;
    if (usedBy) this.usedBy = usedBy;
    if (holder) this.holder = holder;
  }
}

/** The server's `error` word for a request whose capability its owner did not turn on (403): not "unavailable". */
export const TURNED_OFF = "turned off";

/** The server's answer to a secret sent to a version that does not take secrets typed in the page. */
export const SECRETS_COMING = "secrets are not in this version";

export interface ClientOptions {
  /** Default "": the page's own origin. */
  baseUrl?: string;
  token?: string | (() => string);
  fetch?: typeof fetch;
  /** The page's address (default: `location.href`). A secret is sent only to this origin. */
  pageUrl?: string;
}

export interface AltaClient {
  executors(): Promise<ExecutorRow[]>;
  plan(t: Target): Promise<Plan>;
  /**
   * Agrees to a plan. With `onBusy`, a run going in the way is not a refusal: it is told what goes on, then the same
   * agreement is sent again until its turn comes, or until `signal` stops the wait (rejected, `stopped`). The secrets
   * typed wait in memory in this one call, never in a state.
   */
  agree(planId: string, o: { executor: string; way?: string; secretsFrom?: Record<string, object>; onBusy?: (h: Holder) => void; signal?: AbortSignal }): Promise<RunView>;
  /** Asks whether secrets still typed in their fields are good, before the agreement (read only; the fields keep them). */
  checkSecrets(t: { executor: string; args?: Record<string, unknown> }, secretsFrom: Record<string, object>): Promise<Record<string, SecretChecked>>;
  direct(t: Target): Promise<RunView>;
  run(id: string): Promise<RunView>;
  sendInput(id: string, o: { codeFrom: object }): Promise<{ accepted?: boolean }>;
  /** The recording of a plan whose card has `capture`, sent before its agreement (POST /api/capture/<planId>). */
  attach(planId: string, wav: Uint8Array): Promise<{ recorded?: { seconds?: number } }>;
  cancel(id: string): Promise<unknown>;
  undo(id: string): Promise<RunView>;
  waiting(): Promise<{ waiting: unknown; app?: boolean }>;
  showWaiting(): Promise<{ shown: boolean }>;
  /** GET /api/game; `install`: charts of the catalog whose install quest (`core.<chart>.install`) a guide plays;
   *  `quests`: those the page plays, whose checks alone are waited for (the others are served as last read, `checking`). */
  game(fresh?: boolean, install?: readonly string[], quests?: readonly string[]): Promise<unknown>;
  save(): Promise<unknown>;
  /** POST /api/save/changes: what changes in the save (JSON merge patch); the rest stays as it is on the server. */
  changeSave(changes: unknown): Promise<unknown>;
  world(): Promise<unknown>;
  /**
   * Optional: whether a step's proof passes now. The game plugs its own (it evaluates the quest); the fake client
   * answers from its scenario. Without it, a run that ends well stays at "proving" until the page says.
   */
  prove?(t: Target): Promise<"pass" | "fail" | "unverifiable">;
  /**
   * Optional: the result of a step's check as the server read it last (its `fix`: what to do when it does not pass),
   * for a screen that says more than "not yet". Undefined when the step has no check the server read.
   */
  proofOf?(t: Target): Promise<{ status: "pass" | "fail" | "unverifiable"; fix?: { en: string; fr: string } } | undefined>;
  /**
   * The owner's consent to a chart (RFC 0003 §2): writes its release (capability install). `adding`: its questions are
   * asked and the owner has not confirmed yet; the answers are kept, nothing is installed (alta-chart §14).
   */
  chartConsent(id: string, o?: { adding?: boolean }): Promise<ChartAnswered>;
  /**
   * The page that drives an install the owner agreed to goes away before its end: the server runs its steps left that
   * ask nothing (POST /api/charts/drive, capability install), so the install does not stop halfway.
   */
  chartDrive?(id: string, rewrite?: readonly string[]): Promise<unknown>;
  /**
   * An answer for a chart's release, while it is not Ready (RFC 0003 §7): a value (`value`, `answer`) or the provider
   * of a need (`need`, `provider`). 409 `Ready` once the release is Ready: a need's provider then changes through a
   * new revision (`chartChangePlan`, then `chartChange`).
   */
  chartAnswer(a: { id: string; value: string; answer: unknown } | { id: string; need: string; provider: string }): Promise<ChartAnswered>;
  /** Read only: the new revision that binds a need of a Ready release to another provider, and its plan (`inPlace` before Ready). */
  chartChangePlan(a: { id: string; need: string; provider: string }): Promise<ChartChangePlan>;
  /** The owner agrees to that plan (capability install): the new revision is written; `revision` is the plan's `from.revision`. */
  chartChange(a: { id: string; need: string; provider: string; revision: number }): Promise<ChartAnswered>;
  /** Read only: the names of this machine a value's `ideas` propose (GET /api/charts/ideas). */
  chartIdeas?(a: { id: string; value: string }): Promise<{ ideas: string[]; /** What each is called, when its name is the machine's own. */ titles?: Record<string, Text> }>;
  /** Read only: a chart's revisions (GET /api/charts/history), oldest first. */
  chartHistory?(id: string): Promise<{ chart: string; current: number | null; releases: ReleaseRecord[] }>;
  /** Read only: what removing a chart does (its remove quest, how many steps), or why it is refused. */
  chartRemovePlan?(id: string): Promise<{ ok: true; chart: string; quest: string; steps: number; removing: boolean }>;
  /** The owner agrees to remove a chart (capability install): its remove quest (`quest`) undoes what it made, step by step. */
  chartRemove?(id: string): Promise<{ ok: true; chart: string; quest: string }>;
  /** After its remove quest: its release goes to the archive (capability install). */
  chartForget?(id: string): Promise<{ ok: true; chart: string }>;
  /**
   * Installs a chart, or makes a new revision of one installed with other values (capability install): the values
   * are all of them, the ones kept and the one changed. Its install quest (`quest`) then plays what follows;
   * `rewrite` names its steps that run again though their proof holds, their files being new (`chartDrive`).
   */
  chartInstall?(a: { id: string; values: Record<string, unknown> }): Promise<{ ok: true; chart: string; version: string; revision: number; quest: string; rewrite?: string[] }>;
  /** Read only: what the update of an installed chart to the catalog's version asks for (POST /api/charts/update/plan). */
  chartUpdatePlan?(id: string): Promise<ChartUpdatePlan>;
  /** The owner agrees to that update (capability install): `version` and `revision` are the plan's `to` and `from`. */
  chartUpdate?(a: { id: string; version: string; revision: number }): Promise<{ ok: true; chart: string; version: string; revision: number; quest: string; rewrite?: string[]; driving?: true }>;
  /** Turns a chart's automatic updates off (its release is pinned at its version, with the reason) or on again. */
  /** The account already connected on the machine a proof names, and whether it answers (read only). */
  trySignin?(proof: { type: string; [k: string]: unknown }): Promise<SigninTried>;
  chartUpdates?(a: { id: string; on: boolean; reason: string }): Promise<{ ok: true; chart: string; version: string; pinned: boolean }>;
  /** What the owner wants from an installed chart that is personalised (alta-chart §9a), and what it makes with it (§9b). */
  chartPreferences?(id: string): Promise<ChartPreferences>;
  /** The owner writes the words themselves (capability install); null: the chart's defaults again, all of it. */
  chartPreferencesSave?(a: { id: string; text: string | null }): Promise<ChartPreferences>;
  /** What was kept before the last change again (capability install); done twice, nothing has changed. */
  chartPreferencesBack?(id: string): Promise<ChartPreferences>;
  /** The chart's conversation with its agent, opened when there is none (capability ask). */
  chartPersonalize?(id: string): Promise<{ session: { id: string; space: string } }>;
}
/** What POST /api/charts/update/plan answers. */
export interface ChartUpdatePlan {
  chart: string; space: string; title: Text;
  from: { version: string; revision: number }; to: { version: string };
  /** What the new version asks for over the installed one, as ids (alta-chart §8, "Widening"). */
  widens: string[];
  /** All it asks for, in the words of its consent; and the lines the installed version's consent did not have. */
  asks: { en: string; fr: string }; adds: { en: string[]; fr: string[] };
  /** Why the update would be refused now. */
  refused?: { reason: string; detail: string };
}
/** What GET and POST /api/charts/preferences answer. */
export interface ChartPreferences {
  chart: string; space: string; path: string;
  /** The owner's words. */
  text: string;
  /** Something is kept: else every default applies. */
  saved: boolean;
  /** What was kept before the last change can come back. */
  before: boolean;
  /** What each edition of its output (§9b) holds now, in its order; absent for a chart that declares none. */
  editions?: ChartEdition[];
  /** What no longer holds in a new version of the chart, and was set aside. */
  notes?: string[];
}
export interface ChartEdition {
  id: string; title: string; yours: boolean; maxPages: number | null; renderings: ("page" | "message" | "speech")[]; language: string;
  /** `custom`: added for the owner; `script`: its program. */
  sections: { id: string; title: string; custom: boolean; script: string | null }[];
}
/** What POST /api/charts/consent, /api/charts/answer and /api/charts/change answer. */
export interface ChartAnswered { ok?: boolean; chart?: string; revision?: number; written?: boolean; [k: string]: unknown }
/** One step of a change's plan: it runs again (`again`), or comes with the new provider; `run`, what it runs. */
export interface ChartChangeStep { id: string; title: Text; again: boolean; run: { do: string; args: Record<string, unknown> } }
/**
 * What POST /api/charts/change/plan answers: the revision now and the one the change makes, and the plan (the new
 * binding's line, the steps, the services it adds). `same`: the need is already bound to that provider (no plan).
 * `inPlace`: the release is not Ready, the answer rewrites its current revision (`chartAnswer`, no plan).
 */
export interface ChartChangePlan {
  chart: string; need: string; provider: string; same?: true; inPlace?: true;
  from: { revision: number; provider?: string };
  to?: { revision: number; bindings: Record<string, string> };
  plan?: { line: Text; steps: ChartChangeStep[]; widens: string[]; services: { id: string; name: string; purpose?: Text; hosts?: string[]; data?: string[]; account?: string }[] };
}

const enc = encodeURIComponent;

export function createAltaClient(o: ClientOptions = {}): AltaClient {
  const base = (o.baseUrl ?? "").replace(/\/$/, "");
  const page = () => o.pageUrl ?? (typeof location !== "undefined" ? location.href : undefined);
  const token = () => (typeof o.token === "function" ? o.token() : o.token) ?? "";
  return clientOver(fetchTransport(o), { token, page, base });
}

/** The transport of a page: `fetch` to the server at `baseUrl` (the page's own origin by default). */
export function fetchTransport(o: Pick<ClientOptions, "baseUrl" | "fetch"> = {}): Transport {
  const base = (o.baseUrl ?? "").replace(/\/$/, "");
  const doFetch = o.fetch ?? (typeof fetch === "function" ? fetch.bind(globalThis) : undefined);
  return async (path, init) => {
    if (!doFetch) throw new AltaError(0, "network");
    let r: Response;
    // The request that asks an agreed install to go on outlives the page that sent it (the window closes or reloads).
    // So does the one that stops a sign-in nobody can finish any more. Only these: the browser caps every request in flight with `keepalive` at 64 KB together.
    const keepalive = init.method === "POST" && (path === "/api/charts/drive" || path === "/api/runs/cancel");
    try { r = await doFetch(base + path, { method: init.method, body: init.body, headers: init.headers, credentials: "same-origin", ...(keepalive ? { keepalive } : {}) }); }
    catch { throw new AltaError(0, "network"); }
    return { status: r.status, json: await r.json().catch(() => ({})) };
  };
}

/** A request over a transport, with the token; a status outside 2xx is an AltaError with the server's word. */
export function callerOver(transport: Transport, o: { token?: () => string } = {}) {
  const headers = () => {
    const h: Record<string, string> = { "Content-Type": "application/json" };
    const tk = o.token?.();
    if (tk) h["X-Alta-Token"] = tk;
    return h;
  };
  return async function call<T>(method: Method, path: string, body?: unknown): Promise<T> {
    const r = await transport(path, { method, body: body === undefined ? undefined : JSON.stringify(body), headers: headers() });
    const j = (r.json ?? {}) as { error?: unknown; problems?: unknown; reason?: unknown; run?: unknown; usedBy?: unknown; executor?: unknown; title?: unknown };
    if (r.status < 200 || r.status >= 300) {
      const code = typeof j.error === "string" ? j.error.slice(0, 120) : "error";
      const problems = Array.isArray(j.problems) ? j.problems.filter((p): p is string => typeof p === "string").slice(0, 20) : undefined;
      const reason = typeof j.reason === "string" && /^[A-Za-z]{1,40}$/.test(j.reason) ? j.reason : undefined;
      const run = typeof j.run === "string" && /^[\w-]{1,64}$/.test(j.run) ? j.run : undefined;
      const usedBy = Array.isArray(j.usedBy) ? j.usedBy.filter((x): x is string => typeof x === "string").slice(0, 50) : undefined;
      const holder: Holder | undefined = code !== RUN_GOING ? undefined : {
        ...(run ? { run } : {}), ...(typeof j.executor === "string" ? { executor: j.executor.slice(0, 64) } : {}),
        ...(typeof j.title === "string" || (j.title && typeof j.title === "object") ? { title: j.title as Text } : {}),
      };
      throw new AltaError(r.status, code, problems, reason, run, usedBy, holder);
    }
    return r.json as T;
  };
}

/** POST /api/system/signins/try: `answers` absent, not known; `why`, the tool's own words when it refuses. */
export interface SigninTried { signedIn: boolean; account?: string; answers?: boolean; why?: string }

/** The client over any transport (the fake client uses it too, so both build the same requests). */
export function clientOver(transport: Transport, o: { token?: () => string; page?: () => string | undefined; base?: string; pause?: () => Promise<unknown> } = {}): AltaClient {
  const call = callerOver(transport, o);
  const pause = o.pause ?? (() => new Promise(ok => setTimeout(ok, TURN_MS)));
  /** Refuses before anything is taken from a field: another origin, or an unsafe transport. */
  function guard(path: string) {
    if (!safeSecretTarget((o.base ?? "") + path, o.page?.())) throw new AltaError(0, "secret-origin");
  }
  return {
    executors: () => call<{ executors: ExecutorRow[] }>("GET", "/api/runs").then(r => r.executors ?? []),
    plan: t => call<Plan>("POST", "/api/runs/plan", t),
    async agree(planId, a) {
      const handles = Object.entries(a.secretsFrom ?? {});
      let secrets: Record<string, string> | undefined;
      if (handles.length) {
        guard("/api/runs/run");
        secrets = {};
        // Taken (and the fields cleared) all at once, before the request is awaited.
        for (const [name, h] of handles) {
          const v = isSecretHandle(h) ? takeSecret(h) : undefined;
          if (v !== undefined) secrets[name] = v;
        }
        if (!Object.keys(secrets).length) throw new AltaError(0, "secret-missing");
      }
      const body = { planId, agree: true, executor: a.executor, ...(secrets ? { secrets } : {}), ...(a.way ? { way: a.way } : {}) };
      secrets = undefined;
      for (;;) {
        try {
          const run = await call<RunView>("POST", "/api/runs/run", body);
          // Its turn came as the wait was being stopped: nobody asks for it any more.
          if (a.signal?.aborted) { await call("POST", "/api/runs/cancel", { id: run.id }).catch(() => {}); throw new AltaError(0, "stopped"); }
          return run;
        } catch (e) {
          if (a.signal?.aborted) throw new AltaError(0, "stopped");
          if (!a.onBusy || !(e instanceof AltaError) || e.code !== RUN_GOING) throw e;
          a.onBusy(e.holder ?? {});
          await pause();
          if (a.signal?.aborted) throw new AltaError(0, "stopped");
        }
      }
    },
    async checkSecrets(t, from) {
      guard("/api/runs/secrets/check");
      const secrets: Record<string, string> = {};
      for (const [name, h] of Object.entries(from)) { const v = isSecretHandle(h) ? copySecret(h) : undefined; if (v !== undefined) secrets[name] = v; }
      if (!Object.keys(secrets).length) throw new AltaError(0, "secret-missing");
      return (await call<{ answers: Record<string, SecretChecked> }>("POST", "/api/runs/secrets/check", { executor: t.executor, args: t.args ?? {}, secrets })).answers;
    },
    direct: t => call<RunView>("POST", "/api/runs/direct", t),
    run: id => call<RunView>("GET", `/api/runs/${enc(id)}`),
    async sendInput(id, a) {
      guard("/api/runs/input");
      const code = isSecretHandle(a.codeFrom) ? takeSecret(a.codeFrom) : undefined;
      if (!code) throw new AltaError(0, "secret-missing");
      return call("POST", "/api/runs/input", { id, code });
    },
    attach: (planId, wav) => {
      let audio = "";
      for (let i = 0; i < wav.length; i += 0x8000) audio += String.fromCharCode(...wav.subarray(i, i + 0x8000));
      return call("POST", `/api/capture/${enc(planId)}`, { type: "audio/wav", audio: btoa(audio) });
    },
    cancel: id => call("POST", "/api/runs/cancel", { id }),
    undo: id => call<RunView>("POST", "/api/runs/undo", { id }),
    waiting: () => call("GET", "/api/runs/waiting"),
    showWaiting: () => call("POST", "/api/runs/waiting/show", {}),
    game: (fresh = false, install = [], quests = []) => {
      const q = [...(fresh ? ["fresh=1"] : []), ...(install.length ? [`install=${install.map(encodeURIComponent).join(",")}`] : []), ...(quests.length ? [`quest=${quests.map(encodeURIComponent).join(",")}`] : [])];
      return call("GET", q.length ? `/api/game?${q.join("&")}` : "/api/game");
    },
    save: () => call("GET", "/api/save"),
    changeSave: changes => call("POST", "/api/save/changes", changes),
    world: () => call("GET", "/api/world"),
    chartConsent: (id, o) => call<ChartAnswered>("POST", "/api/charts/consent", { id, ...(o?.adding ? { adding: true } : {}) }),
    chartDrive: (id, rewrite) => call("POST", "/api/charts/drive", { id, ...(rewrite?.length ? { rewrite } : {}) }),
    chartAnswer: a => call<ChartAnswered>("POST", "/api/charts/answer", a),
    chartChangePlan: a => call<ChartChangePlan>("POST", "/api/charts/change/plan", a),
    chartChange: a => call<ChartAnswered>("POST", "/api/charts/change", a),
    chartIdeas: a => call("GET", `/api/charts/ideas?id=${enc(a.id)}&value=${enc(a.value)}`),
    chartHistory: id => call("GET", `/api/charts/history?id=${enc(id)}`),
    chartRemovePlan: id => call("POST", "/api/charts/remove/plan", { id }),
    chartRemove: id => call("POST", "/api/charts/remove", { id }),
    chartForget: id => call("POST", "/api/charts/forget", { id }),
    chartInstall: a => call("POST", "/api/charts/install", a),
    chartUpdatePlan: id => call("POST", "/api/charts/update/plan", { id }),
    chartUpdate: a => call("POST", "/api/charts/update", a),
    trySignin: proof => call("POST", "/api/system/signins/try", { proof }),
    chartUpdates: ({ id, on, reason }) => call("POST", on ? "/api/charts/unpin" : "/api/charts/pin", on ? { id } : { id, reason }),
    chartPreferences: id => call("GET", `/api/charts/preferences?id=${enc(id)}`),
    chartPreferencesSave: a => call("POST", "/api/charts/preferences", a),
    chartPreferencesBack: id => call("POST", "/api/charts/preferences", { id, before: true }),
    chartPersonalize: id => call("POST", "/api/charts/personalize", { id }),
  };
}
