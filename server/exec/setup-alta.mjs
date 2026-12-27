// Executors setup.alta-plan, setup.alta-apply and setup.alta-check: one part of the Alta install at a time, through
// the engine's own command (engine/STEPS.md):
//
//   alta-step <part> plan|apply|check --json [--steps IDS] [--with IDS] [--model M] [--channel C] [--embeddings E] [--rerank R] [--database D]
//             [--answers FILE]
//
// - The plan card of every one of them is the part's `plan` (read only, no paid call): what will be done, what is
//   already there, which answers are missing. Each missing answer Alta knows becomes a field of the card (its
//   value comes back as an argument); a need only another step can meet names that step's executor.
// - apply streams the engine's report (its standard error) line by line into the run's journal, as progress over
//   the part's phases (core/runs/phases.ts): the engine prints `== step <id>` when a sub-step starts, and PART_PHASES
//   (alta.mjs) says which phase that sub-step belongs to; a download's percentage moves the phase it happens in. Lines are cleaned (lib: proc.mjs) and never hold a secret: the engine never prints one.
// - The answers (owner slug, name, language, time zone, Telegram group, model) go in a `--answers` file: JSON, mode
//   0600, in a private 0700 folder, only the keys the engine accepts, never a secret, deleted in a `finally`.
// - The proof is the step's own check; `setup.alta-check` runs the part's `check` (read only).
//
// - apply streams: alta-step passes each report line on as alta-bootstrap prints it, so the progress moves during the
//   part, not at its end.
//
// - The part upkeep downloads the memory's model (an hour on a slow network): its apply goes on as a job (../lib/jobs.mjs),
//   so the machine is free for every other action meanwhile. The engine lets its own lock go during the download too.
//
// Secrets (apply only, way `page`): the agents part needs the Telegram bot token to create the agents' topics (engine
// need `telegram_bot_token`). The need becomes a `secret` field of the card; the value comes with the agreement as the
// run's one-time Buffer (`ctx.secret("telegram_token")`) and goes to `alta-step --secrets-stdin` as one JSON line on its
// standard input, built byte by byte (no string copy), zeroed after. Never in argv, the environment, the answers
// file, the journal or the result. The engine keeps the token in memory for O8. The key of a cloud embeddings provider
// is not one of them: it is a sign-in of the provider's row (`signin.cli`, tools openai and voyage), before the part.

import { chmod, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ANSWER_ARGS, PARTS, PART_ITEMS, PART_PHASES, STATUS_WORDS, SUBSTEPS, altaStep, mapNeed, partItems, partWords, phaseOfLine, phaseOfStep, stepOfLine } from "./alta.mjs";
import { argsProblems } from "./args.mjs";
import { execFileSync } from "node:child_process";
import { lastJson, runProgram } from "./proc.mjs";
import { startJob } from "../lib/jobs.mjs";
import { ownerSetup } from "../lib/charts.mjs";
import { core } from "../lib/core.mjs";
import { engineEnv } from "../lib/alta-os.mjs";
import { layModules, modulesInstalled } from "../lib/module-files.mjs";
import { trimmed } from "../lib/secrets.mjs";
import { forget as forgetAutomations } from "../lib/automations-follow.mjs";

const N = await core("charts/needs.ts");

/** The bot token was given once (the first Telegram step, or an earlier run) and the engine reads it from the login
 *  keychain: attributes only here (no -w), the secret is never read by Alta. Never on a test machine's keychain. */
export const TG_KEYCHAIN = { service: "ai.altasystem.telegram-bot", account: "default" };
export function tokenKept() {
  const bin = process.env.ALTA_PLATFORM_SECURITY ?? (process.env.ALTA_SANDBOX === "1" ? null : "/usr/bin/security");
  if (!bin || process.platform !== "darwin" && !process.env.ALTA_PLATFORM_SECURITY) return false;
  try { execFileSync(bin, ["find-generic-password", "-s", TG_KEYCHAIN.service, "-a", TG_KEYCHAIN.account], { stdio: "ignore", timeout: 10000 }); return true; }
  catch { return false; }
}

export const MODES = { "setup.alta-plan": "plan", "setup.alta-apply": "apply", "setup.alta-check": "check" };
const WORKFLOWS = ["ipad", "remarkable", "briefing", "external-drive-ingest", "people-digest", "google", "rhythms", "local-voice", "local-transcription", "owner-voice", "remarkable-channel", "flows-inngest", "library", "email"];
const PLAN_TIMEOUT_MS = 5 * 60 * 1000;
const APPLY_TIMEOUT_MS = 3 * 60 * 60 * 1000;   // the mind part may pull a local model of several GB
/** The parts whose apply goes on as a job, and how long a short one is waited for before it does. */
export const JOB_PARTS = ["upkeep"];
/**
 * An apply that finds another one going (the engine takes one at a time, and refuses the second before it writes
 * anything) is tried again until that one ends, every few seconds and at most this long (shorter in tests).
 */
const BUSY_POLL_MS = Number(process.env.ALTA_BUSY_POLL_MS) || 5000;
const BUSY_WAIT_MS = Number(process.env.ALTA_BUSY_WAIT_MS) || 15 * 60_000;
const JOB_AFTER_MS = 1500;

/**
 * The channel the agents part sets up: the step's own, else the channel the machine is bound to (alta-chart §4a): the
 * owner's default, else a channel provider an installed chart is bound to, else the local inbox (`inbox`, the engine's word `none`). A
 * Telegram group given with the step chooses Telegram. Never a channel the owner did not choose.
 */
export function channelOf(a) {
  if (a?.channel || a?.part !== "agents") return a?.channel;
  // A Telegram group given at this step is the owner choosing Telegram here.
  if (typeof a.telegram === "string" && a.telegram.startsWith("-100")) return "telegram";
  const w = ownerSetup();
  const id = w.owner?.channel ?? N.providersOf("channel").find(p => w.connected.includes(p.id))?.id ?? "inbox";
  return N.provider(id)?.word ?? "none";
}

/** The apps the tools part installs, as the engine names them: Chrome and Obsidian (`apps`), Tailscale (`remote`). */
export const appsOf = a => [...(a?.apps === false || a?.apps === "false" ? [] : ["google-chrome", "obsidian"]), ...(a?.remote === false || a?.remote === "false" ? [] : ["tailscale-app"])];

/** The engine's argv after the program (and alta-step's own path when Python runs it). */
export function stepArgs(mode, a, answersFile = null, secrets = false) {
  const v = [a.part, mode, "--json"];
  if (a.steps) v.push("--steps", a.steps);
  if (a.with) v.push("--with", a.with);
  if (a.model) v.push("--model", a.model);
  const channel = channelOf(a);
  if (channel) v.push("--channel", channel);
  if (a.embeddings) v.push("--embeddings", a.embeddings);
  if (a.rerank) v.push("--rerank", a.rerank);
  if (a.slow) v.push("--slow", a.slow);
  if (a.database) v.push("--database", a.database);
  if (a.part === "tools" && (a.apps !== undefined || a.remote !== undefined)) v.push("--apps", appsOf(a).join(",") || "none");
  if (answersFile) v.push("--answers", answersFile);
  if (secrets) v.push("--secrets-stdin");
  return v;
}

/**
 * Secret argument → the engine's name for it, and the part that takes it.
 * @type {Record<string, { part: string, name: (a?: any) => string }>}
 */
export const SECRET_ARGS = {
  telegram_token: { part: "agents", name: () => "TELEGRAM_BOT_TOKEN" },
};
const plain = b => b >= 0x21 && b <= 0x7e && b !== 0x22 && b !== 0x5c;   // no space, quote or backslash: JSON as is

/**
 * The secrets of the run for this part as JSON lines (a Buffer, built without any string of the value), or null; the
 * run's Buffers it took (to zero); or an error in words. A secret meant for another part is taken and zeroed, unused.
 */
export function secretLines(a, ctx) {
  const taken = [], parts = [];
  for (const [arg, spec] of Object.entries(SECRET_ARGS)) {
    const raw = typeof ctx?.secret === "function" ? ctx.secret(arg) : null;
    if (raw === null || raw === undefined) continue;
    const buf = Buffer.isBuffer(raw) ? raw : Buffer.from(String(raw), "utf8");
    taken.push(buf);
    if (spec.part !== a.part) continue;
    const v = trimmed(buf);
    if (v.length < 8 || v.length > 4096 || !v.every(plain)) return { taken, error: `${arg}: this does not look like a key (one line of letters, digits and signs)` };
    parts.push(Buffer.from(`{"name":"${spec.name(a)}","value":"`), v, Buffer.from(`"}\n`));
  }
  return { taken, stdin: parts.length ? Buffer.concat(parts) : null };
}

/** The answers given as arguments, with the engine's keys. Never a secret (the table has no secret argument here). */
export function answersOf(a) {
  const out = {};
  for (const [arg, key] of Object.entries(ANSWER_ARGS)) if (a[arg] !== undefined && a[arg] !== "") out[key] = a[arg];
  return out;
}

/** Writes the answers file (0600 in a 0700 folder) and gives it to `fn`; the folder is gone afterwards, whatever happens. */
export async function withAnswers(a, fn) {
  const answers = answersOf(a);
  if (!Object.keys(answers).length) return fn(null);
  const dir = await mkdtemp(join(tmpdir(), "alta-answers-"));
  try {
    await chmod(dir, 0o700);
    const file = join(dir, "answers.json");
    await writeFile(file, JSON.stringify(answers) + "\n", { mode: 0o600 });
    await chmod(file, 0o600);
    return await fn(file);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

function validate(id, a) {
  const p = argsProblems(id, a);
  if (p.length) return p;
  if (a.embeddings && a.part !== "memory") p.push("embeddings belongs to the memory part");
  if (a.slow && (a.part !== "mind" || a.model !== "local")) p.push("slow belongs to the mind part, with the model local");
  if (a.rerank && a.part !== "memory") p.push("rerank belongs to the memory part");
  if ((a.apps !== undefined || a.remote !== undefined) && a.part !== "tools") p.push("apps and remote belong to the tools part");
  if (a.database && a.part !== "memory") p.push("database belongs to the memory part");
  if (a.with) {
    const ids = a.with.split(",");
    if (a.part === "modules") for (const w of ids) { if (!WORKFLOWS.includes(w)) p.push(`with: ${w} is not a module of the index`); }
    else if (a.part === "memory") { if (ids.some(w => w !== "supabase")) p.push("with: the memory part only takes the add-on supabase"); }
    else p.push("with belongs to the modules part (module ids) or the memory part (supabase)");
  }
  if (a.steps) {
    if (a.part === "agents") p.push("steps: the agents part runs as a whole");
    else for (const s of a.steps.split(",")) if (!SUBSTEPS[a.part].includes(s)) p.push(`steps: ${s} is not a sub-step of ${a.part}`);
  }
  return p;
}

const shown = (mode, a) => ["alta-step", ...stepArgs(mode, a)].join(" ");

const t2 = (en, fr) => ({ en, fr });

/**
 * What the card of the part memory adds about its embeddings (RFC 0005, "Compatibility"): another provider indexes the
 * whole memory again, and a cloud one is paid by the account of its key; and about its ranking (RFC 0066), which sends
 * each search and never indexes anything again. Null for another part.
 */
export function embeddingsWords(a) {
  if (a?.part !== "memory") return null;
  const p = N.providersOf("embeddings").find(x => x.word === a.embeddings);
  const again = t2("When the way the memory is indexed changes, the whole memory is indexed again.", "Quand la façon d'indexer la mémoire change, toute la mémoire est indexée à nouveau.");
  const r = N.providersOf("rerank").find(x => x.word === a.rerank);
  const ranked = r?.service ? t2(` ${r.service.name} ranks what the memory finds: each search and the excerpts to rank go to ${r.service.name}, paid by the account of the key.`,
    ` ${r.service.name} classe ce que la mémoire trouve : chaque recherche et les extraits à classer partent chez ${r.service.name}, payé par le compte de la clé.`) : t2("", "");
  if (!p || p.local || !p.service) return t2(again.en + ranked.en, again.fr + ranked.fr);
  return t2(`${again.en} With ${p.service.name}, the text of its pages goes to ${p.service.name} and the indexing costs money, paid by the account of the key.${ranked.en}`,
    `${again.fr} Avec ${p.service.name}, le texte de ses pages part chez ${p.service.name} et l'indexation coûte de l'argent, payée par le compte de la clé.${ranked.fr}`);
}
/** Runs alta-step once and gives its alta.step/1 answer (or a made-up `engine` one when it said nothing). */
/**
 * @param {string} mode
 * @param {any} a
 * @param {{ signal?: AbortSignal, onLine?: (line: string) => void, timeoutMs?: number, stdin?: string | Buffer | null }} [opts]
 */
async function step(mode, a, { signal, onLine, timeoutMs, stdin = null } = {}) {
  const s = altaStep();
  if (!s || !s.cmd) return { status: "engine", exit: 2, steps: [], needs: [], missing: [], summary: {}, error: s ? `${s.missing} is missing` : "alta-step was not found" };
  return withAnswers(a, async file => {
    const r = await runProgram(s.cmd, [...s.pre, ...stepArgs(mode, a, file, !!stdin)], { signal, onLine, timeoutMs, stdin, env: await engineEnv() });
    const j = lastJson(r.stdout);
    if (!j || j.schema !== "alta.step/1" || ((r.timedOut || r.aborted) && j.status !== "ok")) {
      return { status: "engine", exit: r.code, steps: [], needs: [], missing: [], summary: {}, error: r.timedOut ? "the install took too long" : r.aborted ? "cancelled" : (r.stderrTail.at(-1) ?? `alta-step exited ${r.code}`) };
    }
    return j;
  });
}

const clean = l => ({ kind: String(l?.kind ?? "NOTE").slice(0, 8), where: String(l?.where ?? "").slice(0, 40), text: String(l?.text ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, 300) });

/** What Alta shows of an alta.step/1 answer: no path, no engine root, the needs in Alta's terms. */
export function view(j, a) {
  const steps = (Array.isArray(j.steps) ? j.steps : []).slice(0, 120).map(clean);
  const count = k => steps.filter(s => s.kind === k).length;
  // An engine that could not do its work says why on its last FAIL line: the card and the page show it.
  const why = ["engine", "usage"].includes(j.status) && Array.isArray(j.steps) ? j.steps.filter(s => s?.kind === "FAIL").at(-1) : null;
  const error = j.error ? String(j.error).slice(0, 300) : why ? clean(why).text : "";
  return {
    part: a.part, status: j.status, exit: j.exit,
    words: STATUS_WORDS[j.status] ?? STATUS_WORDS.engine,
    steps,
    // What blocked, as the engine says it (English): every FAIL line, even past the first 120 lines of the report.
    fails: (Array.isArray(j.steps) ? j.steps : []).filter(s => s?.kind === "FAIL").slice(0, 12).map(clean),
    counts: { todo: count("DIFF"), done: count("OK"), warn: count("WARN"), fail: count("FAIL"), need: count("NEED") },
    needs: (Array.isArray(j.needs) && j.needs.length ? j.needs : j.need ? [j.need] : []).slice(0, 12).map(n => mapNeed(n, { model: a.model })),
    ask: (Array.isArray(j.ask) ? j.ask : []).slice(0, 12).map(x => ({ key: String(x?.key ?? ""), question: String(x?.question ?? "").slice(0, 200), default: x?.default == null ? null : String(x.default).slice(0, 120) })),
    missing: Array.isArray(j.missing) ? j.missing.filter(p => PARTS.includes(p)) : [],
    ...(error ? { error } : {}),
  };
}

/**
 * The sentence of a card whose plan already holds FAIL lines (the engine read the machine and something in the way is
 * never overwritten): how many, and the first four as the engine says them (English). Undefined when the plan holds none.
 */
export function failLead(v) {
  const fails = Array.isArray(v?.fails) ? v.fails : [];
  if (v?.status !== "fail" || !fails.length) return undefined;
  const n = fails.length, shown = fails.slice(0, 4).map(f => `${f.where}: ${f.text}`.trim()).join("; "), more = n - Math.min(n, 4);
  return {
    en: `As this machine stands, ${n === 1 ? "one line of this step would fail" : `${n} lines of this step would fail`}: ${shown}${more ? `; and ${more} more` : ""}.`,
    fr: `Dans l'état actuel de cette machine, ${n === 1 ? "une ligne de cette étape échouerait" : `${n} lignes de cette étape échoueraient`} : ${shown}${more ? ` ; et ${more} de plus` : ""}.`,
  };
}

const make = id => {
  const mode = MODES[id];
  const ex = {
    id,
    validate(a) { return validate(id, a ?? {}); },
    probe(_a) { const s = altaStep(); return { found: !!s?.cmd, missing: s?.missing ?? (s ? null : "alta-step") }; },
    async plan(a, probe) {
      const { ALTA_RUNTIME: runtime } = await engineEnv(), w = partWords(a.part, runtime);
      /** @type {import("./proc.mjs").PlanCard} */
      const card = {
        summary: `${mode === "apply" ? "Install" : mode === "check" ? "Check" : "Read the plan of"} the part ${a.part} of Alta`,
        title: w.title,
        command: shown(mode, a),
        writes: mode === "apply" ? [`the part ${a.part} of Alta on this machine: ${w.what.en}`] : [],
        reversible: mode !== "apply",
        // The short list the card shows first (core/runs/card.ts): what this part installs, a few words each.
        items: partItems(a.part, null, a.part === "tools" ? appsOf(a) : undefined, runtime),
        ...(mode === "check" ? {} : { duration: PART_ITEMS[a.part].duration, ...(PART_ITEMS[a.part].size ? { size: PART_ITEMS[a.part].size } : {}) }),
      };
      const emb = mode === "check" ? null : embeddingsWords(a);
      const plus = x => (emb ? { en: `${x.en} ${emb.en}`, fr: `${x.fr} ${emb.fr}` } : x);
      if (!probe?.found) {
        return { ...card, body: plus({ en: `It installs ${w.what.en}.`, fr: `Elle installe ${w.what.fr}.` }),
          blocked: { en: "The Alta install engine is not on this machine yet: the machine has to be prepared first.", fr: "Le moteur d'installation d'Alta n'est pas encore sur cette machine : la machine doit d'abord être préparée." } };
      }
      if (mode === "check") {
        return { ...card, body: { en: `Checks, without changing anything, that the part ${a.part} is in place: ${w.what.en}.`, fr: `Vérifie, sans rien changer, que la partie ${a.part} est en place : ${w.what.fr}.` } };
      }
      // The part's own plan: read only by the engine's contract (no write, no paid call).
      const v = view(await step("plan", a, { timeoutMs: PLAN_TIMEOUT_MS }), a);
      const body = plus({
        en: `${v.words.en} It installs ${w.what.en}. ${v.counts.todo} thing(s) to do, ${v.counts.done} already in place.`,
        fr: `${v.words.fr} Elle installe ${w.what.fr}. ${v.counts.todo} chose(s) à faire, ${v.counts.done} déjà en place.`,
      });
      /** @type {import("./proc.mjs").PlanCard} */
      const out = { ...card, body, items: partItems(a.part, v.steps, a.part === "tools" ? appsOf(a) : undefined, runtime), status: v.status, steps: v.steps, counts: v.counts, needs: v.needs, ask: v.ask, missing: v.missing };
      // A secret the part needs: a password field of the card, its value sent with the agreement only.
      // The engine asks the bot token only at apply (O8 creates the topics then): its plan shows the topics to create.
      const secretArgs = mode !== "apply" ? [] : [...new Set([...v.needs.filter(n => n.secret).map(n => n.arg),
        ...(a.part === "agents" && channelOf(a) !== "none" && a.telegram !== "skip" && v.steps.some(s => s.kind === "DIFF" && /^O[78]\b/.test(s.where)) && !tokenKept() ? ["telegram_token"] : [])])];
      if (secretArgs.length) Object.assign(out, { ways: ["page"], secret: { input: secretArgs[0], inputs: secretArgs, via: "stdin" } });
      // The plan already says what would fail: the card says it before the button, never after a run that fails again.
      const lead = mode === "apply" ? failLead(v) : undefined;
      if (lead) out.lead = lead;
      if (mode === "apply") {
        out.undo = { how: "command", command: "engine/uninstall.sh", text: { en: "Alta's own uninstaller removes what the install added; Alta never deletes anything.", fr: "Le désinstalleur d'Alta retire ce que l'installation a ajouté ; Alta n'efface jamais rien." } };
        if (v.missing.length) out.blocked = { en: `Needs these parts first: ${v.missing.join(", ")}.`, fr: `Demande d'abord ces parties : ${v.missing.join(", ")}.` };
        else if (["unsupported", "engine", "usage", "busy"].includes(v.status)) out.blocked = { en: `${v.words.en}${v.error ? ` (${v.error})` : ""}`, fr: `${v.words.fr}${v.error ? ` (${v.error})` : ""}` };
      }
      return out;
    },
    /** @param {any} a @param {import("./proc.mjs").RunCtx} [ctx] */
    async run(a, ctx = {}) {
      const { signal, log, progress } = ctx;
      const sec = mode === "apply" ? secretLines(a, ctx) : { taken: [], stdin: null };
      try {
        if (sec.error) return { ok: false, part: a.part, error: sec.error };
        if (mode !== "apply" || !JOB_PARTS.includes(a.part)) {
          const r = await ex.apply(a, { signal, log, progress, stdin: sec.stdin });
          // Its proof is read next: never an answer kept from before the agreement.
          if (mode === "apply") forgetAutomations();
          // The agents it added get their topics in the owner's group, when there is one.
          if (mode === "apply" && a.part === "agents" && r.ok) {
            // Loaded here: an adapter runs this executor, and the topics act through the adapters.
            const { topicsAfter } = await import("./channel-topics.mjs");
            await topicsAfter({ signal, log });
          }
          return r;
        }
        const job = startJob();
        const ended = ex.apply(a, { signal, log, progress, stdin: null }).catch(e => ({ ok: false, part: a.part, fails: [], error: String(e?.message ?? e).slice(0, 300) }))
          .then(r => { job.end(r.ok, r.ok ? undefined : r.error); return r; });
        // A short one answers with its end; a long one answers now and goes on.
        const first = await Promise.race([ended, new Promise(r => setTimeout(() => r(null), JOB_AFTER_MS))]);
        return first ?? { ok: true, part: a.part, job: job.id, running: true };
      } finally {
        sec.stdin?.fill(0);
        for (const b of sec.taken) b.fill(0);
      }
    },
    async apply(a, { signal, log, progress, stdin }) {
      let phase = null, within = 0;
      const onLine = line => {
        log?.(line);
        if (mode !== "apply") return;
        // A sub-step starts or reports (H3, S3, O8…): its phase, and how far into the phase's sub-steps it is.
        const id = stepOfLine(line), ph = id ? phaseOfStep(a.part, id) : null;
        if (ph) {
          const ids = PART_PHASES[a.part][ph], w = Math.round((ids.indexOf(id) / ids.length) * 100);
          within = ph === phase ? Math.max(within, w) : w;
          phase = ph;
          progress?.(phase, within);
          return;
        }
        const named = phaseOfLine(a.part, line);
        if (named && named !== phase) { phase = named; within = 0; progress?.(phase, 0); }
        // A download inside the phase going ("downloading the local model qwen3:4b: 45%"): its own percentage.
        const pct = phase && /download/i.test(line) ? /(\d{1,3})\s?%/.exec(line) : null;
        if (pct) { within = Math.max(within, Math.min(99, Number(pct[1]))); progress?.(phase, within); }
      };
      const modules = mode === "apply" && a.part === "modules" && a.with ? a.with.split(",") : [];
      for (const id of layModules(modules)) log?.(`the files of the module ${id} are those of the version installed`);
      const once = () => step(mode, a, { signal, onLine, stdin, timeoutMs: mode === "apply" ? APPLY_TIMEOUT_MS : PLAN_TIMEOUT_MS });
      let j = await once();
      if (mode === "apply" && j.status === "busy") log?.("another install is running: this one goes on when it ends");
      for (const until = Date.now() + BUSY_WAIT_MS; mode === "apply" && j.status === "busy" && Date.now() < until && !signal?.aborted;) {
        await new Promise(r => { const t = setTimeout(done, BUSY_POLL_MS); function done() { clearTimeout(t); signal?.removeEventListener("abort", done); r(null); } signal?.addEventListener("abort", done, { once: true }); });
        if (!signal?.aborted) j = await once();
      }
      const v = view(j, a);
      const ok = mode === "plan" ? ["ok", "diff"].includes(v.status) : v.status === "ok";
      if (ok) modulesInstalled(modules);
      // Why it stopped, kept with the run and the part: the engine's own error, else its first FAIL line (without the number of its step), else what it asks.
      const why = v.error ?? (v.fails[0] ? `${v.fails[0].where.replace(/^[A-Z]\d+ /, "")}: ${v.fails[0].text}` : v.ask[0]?.question);
      return { ok, ...v, ...(ok ? {} : { error: why || `${a.part}: ${v.status}` }) };
    },
  };
  return ex;
};

// One file, three executors: the engine takes the one asked for from `byId`.
export default {
  ids: Object.keys(MODES),
  byId: Object.fromEntries(Object.keys(MODES).map(id => [id, make(id)])),
};
