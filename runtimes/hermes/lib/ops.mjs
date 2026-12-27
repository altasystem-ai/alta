// bind, automation.set and repair of the adapter hermes (docs/standards/alta-runtime-0.1.md §3). Seen on Hermes Agent
// v1.0.8 (runtimes/hermes/README.md):
//
//   bind mind      `config set model.provider …` in the agent's profile (no agent: the default profile, which new
//                  profiles copy). claude → `anthropic` (Hermes reads Claude Code's own sign-in; a key, when the run
//                  has one in ctx.secrets.key, goes to the profile's .env as ANTHROPIC_API_KEY); codex → `openai-codex`
//                  (Hermes' own sign-in or Codex CLI's ~/.codex/auth.json); local → `custom` with `model.base_url`, an
//                  OpenAI-compatible endpoint such as Ollama's http://127.0.0.1:11434/v1, `model.default` and
//                  `model.context_length`, the window the server really serves (lib/local-model.mjs: on Ollama, a
//                  variant of the model that carries it). Bound to another mind, these keys go. No secret
//                  ever in argv: Hermes' `config set TELEGRAM_BOT_TOKEN …` would take one there, so the adapter writes
//                  the profile's .env itself (mode 0600).
//   bind channel   telegram: the token from ctx.secrets.token → TELEGRAM_BOT_TOKEN in the profile's .env, the owner's
//                  Telegram user ids (args.users) → TELEGRAM_ALLOWED_USERS, then `hermes gateway restart --yes` so the
//                  host gateway serves it. args.code: `hermes pairing approve telegram <code>` (somebody the bot does not
//                  know gets a code from it), answered with who was let in, from Hermes' own store. primary, args.to:
//                  TELEGRAM_HOME_CHANNEL, where Hermes sends what no conversation asked for (RFC 0041).
//   bind browser   agent-chrome: `browser.headed` true and a persistent `browser.user_data_dir` in the profile (its own
//                  Chromium, apart from the owner's); vm-chromium: the same, headless (the server's Chromium).
//   automation.set the profile's job alta:<chart>:<key>: on `cron resume`, off `cron pause`, once `cron run` when it is
//                  on (the host gateway's next tick), else a one-shot copy `alta:<chart>:<key>:once` at an ISO time a minute ahead (Hermes
//                  refuses to run a paused job, and `resume --run-now` would leave it on). The input's `owner` (the
//                  chart that declares the key) is written on the job's label (lib/observe.mjs); the copy has none.
//   repair         service.restart, runtime.recover: `hermes gateway restart`, of a dead gateway only (its state file
//                  is there and names no live process). Anything else is refused, changing nothing: no state file
//                  (that is an install, not a repair), a live process in any state (starting, degraded, draining: it is
//                  not dead). Never `--yes` (Hermes' alias of `--interrupt`): when Hermes itself refuses because work
//                  is running, its refusal stands. automation.rerun: `cron run` of the automation's job.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { core } from "../../../server/lib/core.mjs";
import { gatewayState } from "./install.mjs";
import { AGENT, chartModel, jobOf, jobsOf, modelFor } from "./agent.mjs";
import { agentHome, envHas, hm, pflag, say, setEnv, shown, why } from "./hm.mjs";
import { isVariantOf, served } from "./local-model.mjs";
import { labelsDiffer, ownerOf, ownerProblem, writeLabels } from "./observe.mjs";

const URL_OK = u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) && !x.username && !x.password && !x.search && !x.hash; } catch { return false; } };
const MODEL = /^[\w.:/@+-]{1,200}$/;
const N = await core("charts/needs.ts");
const text = x => typeof x === "string";
/** A pairing code as Hermes writes one: 8 letters and digits. */
const CODE = /^[A-Za-z0-9]{8}$/;
const set = (agent, path, value) => [...pflag(agent), "config", "set", path, value];

// ---------------------------------------------------------------- bind

const MINDS = {
  claude: { provider: "anthropic", key: "ANTHROPIC_API_KEY" },
  codex: { provider: "openai-codex" },
  local: { provider: "custom" },
};

export function bindValidate(i, manifest) {
  const p = [];
  const kinds = { mind: [...manifest.provides.mind, "local"], channel: manifest.provides.channel, browser: manifest.provides.browser };
  if (i?.kind === "transcription") return ["kind transcription: Hermes does not transcribe voice notes with a program of this machine (capability transcription: none)"];
  if (!kinds[i?.kind]) return ["kind: mind, channel or browser"];
  if (!kinds[i.kind].includes(i.provider)) p.push(`provider: ${kinds[i.kind].join(", ") || "none on Hermes"}`);
  if (i.agent !== undefined && (!text(i.agent) || !AGENT.test(i.agent))) p.push("agent: an agent id");
  if (i.kind === "browser" && (!i.agent || i.agent === "main")) p.push("agent: the agent that browses");
  const a = i.args ?? {};
  if (i.kind === "mind" && i.provider === "local") {
    if (!URL_OK(a.baseUrl)) p.push("args.baseUrl: the http(s) address of an OpenAI-compatible endpoint, no account in it");
    if (a.model !== undefined && (!text(a.model) || !MODEL.test(a.model))) p.push("args.model: a model id");
    if (a.context !== undefined && a.model === undefined) p.push("args.context: given with args.model");
    if (a.context !== undefined && !(Number.isInteger(a.context) && a.context >= 64000 && a.context <= 1048576)) p.push("args.context: the window the server serves, 64000 tokens or more (Hermes' floor)");
  }
  // A space's group routed to one agent (channel.group): not written by this adapter yet; refused, never taken as a
  // connection of the bot.
  if (i.kind === "channel" && a.group !== undefined) p.push("args.group: this adapter does not route a space's group yet");
  if (i.kind === "channel" && a.topics !== undefined) p.push("args.topics: this adapter does not give each agent a topic yet");
  if (i.kind === "channel" && a.code !== undefined && (!text(a.code) || !CODE.test(a.code.trim()))) p.push("args.code: the pairing code the bot sent");
  // RFC 0041: where the runtime sends the messages no conversation asked for: the person paired, a Telegram user id.
  if (i.kind === "channel" && i.primary === true && (!text(a.to) || !/^\d{1,20}$/.test(a.to))) p.push("args.to: nobody is paired on Telegram yet: the pairing comes first");
  if (i.kind === "channel" && a.users !== undefined && (!text(a.users) || !/^\d+(,\d+)*$/.test(a.users))) p.push("args.users: Telegram user ids, comma separated");
  return p;
}

/** The keys of a local model: gone when the profile is bound to another mind. */
const LOCAL_KEYS = ["model.base_url", "model.default", "model.context_length"];
/** A key of the profile's config, as text; "" when it is not set, null when Hermes did not answer. */
async function cfgGet(agent, k) {
  const r = await hm([...pflag(agent), "config", "get", k, "--json"], { timeout: 60000 });
  if (!r.ok) return null;
  try { return String(JSON.parse(r.out) ?? ""); } catch { return ""; }
}

/** Is it a model as Claude's or ChatGPT's provider writes it on Hermes: a name, with no maker in front. */
const ownName = model => !!model && !model.includes("/");

/** Where Hermes sends a message no conversation asked for. */
const HOME_CHANNEL = "TELEGRAM_HOME_CHANNEL";

/** What a bind writes: config keys (argv, never a secret; null: known once the model's server answered) and .env keys (names of the secrets it takes from ctx). */
function bindWrites(i) {
  const agent = i.agent ?? "main", a = i.args ?? {};
  if (i.kind === "mind") {
    const m = MINDS[i.provider];
    const cfg = [["model.provider", m.provider]];
    // Hermes' own default model is another provider's name: bound, the profile thinks with the model
    // its chart gives, else the one Alta names.
    if (i.provider !== "local") cfg.push(["model.default", modelFor(m.provider, chartModel(agent, m.provider) ?? N.tierModel(i.provider))]);
    if (i.provider === "local") {
      cfg.push(["model.base_url", a.baseUrl]);
      if (a.model) cfg.push(["model.default", a.model], ["model.context_length", a.context ? String(a.context) : null]);
    }
    return { agent, cfg, env: m.key ? [[m.key, "key"]] : [], restart: false };
  }
  if (i.kind === "channel" && i.primary === true) return { agent, cfg: [], env: [[HOME_CHANNEL, null, a.to]], restart: true };
  if (i.kind === "channel") return { agent, cfg: [], env: [["TELEGRAM_BOT_TOKEN", "token"], ...(a.users ? [["TELEGRAM_ALLOWED_USERS", null, a.users]] : [])], restart: true };
  return { agent, cfg: [["browser.headed", i.provider === "agent-chrome" ? "true" : "false"], ["browser.user_data_dir", join(agentHome(agent), "browser-profile")]], env: [], restart: false };
}

/** Is this bind the approval of a pairing code? */
const pairing = i => i.kind === "channel" && i.args?.code !== undefined;
const pairArgs = i => [...pflag(i.agent ?? "main"), "pairing", "approve", "telegram", i.args.code.trim().toUpperCase()];
/** The Telegram users Hermes lets in: { <id>: <when> }, from its pairing store. Files only. */
function approved(agent) {
  for (const dir of ["platforms/pairing", "pairing"]) {
    try {
      const x = JSON.parse(readFileSync(join(agentHome(agent), dir, "telegram-approved.json"), "utf8"));
      return Object.fromEntries(Object.entries(x).filter(([id]) => /^\d{1,20}$/.test(id)).map(([id, v]) => [id, Number(v?.approved_at) || 0]));
    } catch { /* not there: the other folder, or nobody */ }
  }
  return {};
}

export function bindPlan(i) {
  if (pairing(i)) return {
    summary: "Hermes: approve the Telegram pairing code",
    title: say("Let the Telegram messages in", "Laisser entrer les messages Telegram"),
    body: say("Hermes approves the code the bot sent, and lets that sender talk to the agent.", "Hermes approuve le code envoyé par le bot, et laisse cet expéditeur parler à l'agent."),
    command: shown(pairArgs(i)),
    writes: ["Hermes' Telegram allowed senders"],
    reversible: false,
    undo: { how: "command", command: shown(["pairing", "revoke", "telegram", "<user id>"]), text: say("Hermes takes an approval back by the sender's id.", "Hermes reprend un accord par l'identifiant de l'expéditeur.") },
  };
  if (i.kind === "channel" && i.primary === true) return {
    summary: "Hermes: automatic messages on Telegram",
    title: say("Send automatic messages on Telegram", "Envoyer les messages automatiques sur Telegram"),
    body: say("The messages no conversation asked for (automations, reminders, alerts) go to the person paired on Telegram. Hermes' gateway restarts once.", "Les messages qu'aucune conversation n'a demandés (automatisations, rappels, alertes) vont à la personne jumelée sur Telegram. La gateway de Hermes redémarre une fois."),
    command: "hermes gateway restart --yes",
    writes: [`~/.hermes/.env: ${HOME_CHANNEL}`],
    reversible: true,
    undo: { how: "none", text: say("Pairing another person changes it.", "Jumeler une autre personne le change.") },
  };
  const w = bindWrites(i);
  const what = i.kind === "mind" ? say(`think with ${i.provider}`, `penser avec ${i.provider}`) : i.kind === "channel" ? say("talk on Telegram", "parler sur Telegram") : say(`browse with ${i.provider}`, `naviguer avec ${i.provider}`);
  const variant = i.kind === "mind" && i.provider === "local" && i.args.model;
  const who = w.agent === "main" ? say("Hermes", "Hermes") : say(`the agent ${w.agent}`, `l'agent ${w.agent}`);
  return {
    summary: `Hermes: ${what.en}`,
    title: say(`Let ${who.en} ${what.en}`, `Faire ${what.fr} à ${who.fr}`),
    body: say(`Writes ${w.cfg.map(([k]) => k).concat(w.env.map(([k]) => `${k} (in its .env, mode 600${i.kind === "mind" ? ", only when a key is given" : ""})`)).join(", ")} in the profile${w.restart ? ", then restarts Hermes' gateway" : ""}.${variant ? " On Ollama, a variant of the model with the long memory of a conversation Hermes needs is added beside it: the same weights, no download." : ""}`,
      `Écrit ${w.cfg.map(([k]) => k).concat(w.env.map(([k]) => `${k} (dans son .env, mode 600${i.kind === "mind" ? ", seulement si une clé est donnée" : ""})`)).join(", ")} dans le profil${w.restart ? ", puis redémarre la gateway de Hermes" : ""}.${variant ? " Avec Ollama, une variante du modèle, avec la longue mémoire de conversation que Hermes demande, est ajoutée à côté : les mêmes poids, aucun téléchargement." : ""}`),
    command: [...w.cfg.map(([k]) => shown([...pflag(w.agent), "config", "set", k, "…"])), ...(w.restart ? ["hermes gateway restart --yes"] : [])].join("; "),
    writes: [`${w.agent === "main" ? "~/.hermes" : `~/.hermes/profiles/${w.agent}`}/${w.env.length ? ".env, " : ""}config.yaml`],
    reversible: true,
    undo: { how: "command", text: say("Bind it again with another provider.", "Le relier à un autre fournisseur.") },
  };
}

/** @param {any} i @param {import("../../lib/home.mjs").RunCtx} [ctx] */
export async function bindApply(i, { secrets = {}, signal, log } = {}) {
  const w = bindWrites(i);
  if (!existsSync(join(agentHome(w.agent), "config.yaml"))) return { ok: false, error: `the agent ${w.agent} is not on Hermes` };
  if (pairing(i)) {
    // Hermes ends with 0 either way: its words, then its store, say whether it let the sender in.
    const r = await hm(pairArgs(i), { signal, timeout: 60000 });
    if (!r.ok || !/Approved!/.test(r.out)) return { ok: false, error: r.ok ? (/locked out/.test(r.out) ? "too many wrong codes: Hermes waits an hour before the next one" : "no request waits with this code: it lasts an hour, and a new message to the bot gives another") : why(r, "hermes pairing approve failed") };
    const who = Object.entries(approved(w.agent)).sort((a, b) => b[1] - a[1])[0]?.[0];
    log?.("pairing approved");
    return { ok: true, ...(who ? { who } : {}) };
  }
  let gone = [];
  if (i.kind === "mind" && i.provider === "local" && i.args.model) {
    const s = await served(i.args, { signal, log });
    if (!s.ok) return s;
    w.cfg = w.cfg.map(([k, v]) => (k === "model.default" ? [k, s.model] : k === "model.context_length" ? [k, s.context ? String(s.context) : null] : [k, v]));
    if (!s.context) gone = ["model.context_length"];
  } else if (i.kind === "mind" && i.provider !== "local") {
    const now = await cfgGet(w.agent, "model.provider"), model = await cfgGet(w.agent, "model.default");
    if (now === null || model === null) return { ok: false, error: "hermes config get did not answer: nothing was changed" };
    if (now === MINDS.local.provider) gone = LOCAL_KEYS;
    // Bound to this mind already: the model the owner chose for it stays.
    if (now === MINDS[i.provider].provider && ownName(model)) w.cfg = w.cfg.filter(([k]) => k !== "model.default");
  }
  const env = {};
  const held = [];
  for (const [k, from, value] of w.env) {
    if (from === null) { env[k] = value; continue; }
    // The run lends each secret once, as a Buffer (or a string): read it once, zero the Buffer after use.
    const v = secrets?.[from];
    if (Buffer.isBuffer(v)) held.push(v);
    const s = Buffer.isBuffer(v) ? v.toString("utf8").trim() : text(v) ? v.trim() : "";
    if (s) env[k] = s;
    else if (i.kind === "channel") return { ok: false, error: "the bot's token is missing" };
  }
  const wipe = () => { for (const b of held) b.fill(0); for (const k of Object.keys(env)) env[k] = ""; };
  if (Object.keys(env).length) {
    try { await setEnv(agentHome(w.agent), env); } catch (e) { wipe(); return { ok: false, error: String(e?.message ?? e).replace(/=.*/, "") }; }
    log?.(`${Object.keys(env).join(", ")} written in the profile's .env`);
  }
  wipe();
  for (const k of gone) {
    if (!(await cfgGet(w.agent, k))) continue;
    const r = await hm([...pflag(w.agent), "config", "unset", k], { signal, timeout: 60000 });
    if (!r.ok) return { ok: false, error: why(r, `config unset ${k} failed`) };
  }
  for (const [k, v] of w.cfg) {
    if (v === null) continue;
    const r = await hm(set(w.agent, k, v), { signal, timeout: 60000 });
    if (!r.ok) return { ok: false, error: why(r, `config set ${k} failed`) };
  }
  if (w.restart && (await gatewayState()).known) {
    const r = await hm(["gateway", "restart", "--yes"], { signal, timeout: 180000 });
    if (!r.ok) return { ok: false, error: why(r, "hermes gateway restart failed") };
  }
  return { ok: true };
}

export async function bindCheck(i) {
  const w = bindWrites(i);
  const home = agentHome(w.agent);
  if (!existsSync(join(home, "config.yaml"))) return { ok: false };
  if (pairing(i)) return { ok: Object.keys(approved(w.agent)).length > 0 };
  for (const [k, v] of w.cfg) {
    const got = await cfgGet(w.agent, k);
    // The variant of an Ollama model says its window in its name; the window beside it is then the one served.
    if (k === "model.default" && (isVariantOf(got, v) || (i.provider !== "local" && ownName(got)))) continue;
    if (v !== null && got !== v) return { ok: false };
  }
  const need = w.env.filter(([, from]) => from === null || from === "token").map(([k]) => k);
  return { ok: (await envHas(home, need)).length === need.length };
}

/**
 * check `model { mind }`: the default profile thinks with that mind (`config get model.provider`, read only, no model
 * call): claude `anthropic`, codex `openai-codex`, local `custom`. The proof of `bind { kind: "mind" }`, the step a chart
 * generates for a mind need (alta-chart §4a). Never reads a key.
 */
export async function modelCheck(k, via = "") {
  const want = MINDS[k?.mind]?.provider;
  if (!want) return { status: "unverifiable", detail: `model: unknown mind ${String(k?.mind)}${via}` };
  if (!existsSync(join(agentHome("main"), "config.yaml"))) return { status: "fail", detail: `Hermes has no profile yet${via}` };
  const r = await hm(["config", "get", "model.provider", "--json"], { timeout: 60000 });
  if (!r.ok) return { status: "unverifiable", detail: `hermes config get did not answer${via}` };
  let got;
  try { got = JSON.parse(r.out); } catch { got = r.out.trim(); }
  return String(got) === want ? { status: "pass", detail: `Hermes thinks with ${k.mind}${via}` } : { status: "fail", detail: `Hermes does not think with ${k.mind} yet${via}` };
}

/**
 * check `channel { id, state?: "paired" | "default" }`: the profile's .env names the bot's token (never read out), the gateway runs, and Hermes
 * says that it reached Telegram (`platforms` of its state file). Not there yet (its Telegram parts installed at the first
 * use, a network that blinks): unverifiable. Refused, or a trouble Hermes says needs a person: fail, with Hermes' code.
 */
export async function channelCheck(k, via = "") {
  const agent = String(k.agent ?? "main");
  if (!AGENT.test(agent)) return { status: "unverifiable", detail: "channel: an agent id" };
  const provider = k.provider ?? k.id ?? "telegram", state = k.state;
  if (provider !== "telegram") return { status: "unverifiable", detail: `channel ${String(provider)}: not on Hermes${via}` };
  if (state !== undefined && state !== "paired" && state !== "default") return { status: "unverifiable", detail: `channel telegram: unknown state ${String(state)}${via}` };
  const has = (await envHas(agentHome(agent), ["TELEGRAM_BOT_TOKEN"])).length === 1;
  if (!has) return { status: "fail", detail: `Telegram is not connected for ${agent}${via}` };
  // Somebody Hermes lets in: a code approved, or the ids given with the token.
  if (state === "paired" && !Object.keys(approved(agent)).length && !(await envHas(agentHome(agent), ["TELEGRAM_ALLOWED_USERS"])).length) return { status: "fail", detail: `nobody is paired on Telegram for ${agent}${via}` };
  if (state === "default" && !(await envHas(agentHome(agent), [HOME_CHANNEL])).length) return { status: "fail", detail: `no person is set for the automatic messages on Telegram${via}` };
  // The gateway serves the channel: while it does not run, whether Telegram works cannot be told (alta-chart §13: the
  // runtime's own `runtime-alive` proof is the one that fails for that cause).
  const g = await gatewayState();
  if (g.alive && !g.running) return { status: "unverifiable", detail: `Telegram is set for ${agent}; Hermes' gateway is starting or stopping${via}` };
  if (!g.running) return { status: "unverifiable", detail: `Telegram is set for ${agent}; Hermes' gateway does not run, so the channel cannot be read${via}` };
  const p = g.platforms[agent === "main" ? "telegram" : `${agent}:telegram`];
  if (p?.state === "connected") return { status: "pass", detail: `Telegram is connected for ${agent}${via}` };
  const code = /^[a-z0-9_-]{1,60}$/i.test(String(p?.error_code ?? "")) ? ` (${p.error_code})` : "";
  if (p?.state === "fatal" || p?.state === "disabled" || p?.needs_attention === true) return { status: "fail", detail: `Hermes could not connect Telegram for ${agent}${code}${via}` };
  return { status: "unverifiable", detail: `Hermes is connecting Telegram for ${agent}${code}${via}` };
}

// ---------------------------------------------------------------- automation.set

const STATES = ["on", "off", "once"];
export function autoValidate(i) {
  const p = [];
  if (!text(i?.agent) || !AGENT.test(i.agent)) p.push("agent: the automation's agent");
  if (!text(i?.chart)) p.push("chart: the chart of the automation");
  if (!text(i?.key) || !/^[a-z][a-z0-9-]{0,63}$/.test(i.key)) p.push("key: the automation's key");
  if (!STATES.includes(i?.state)) p.push("state: on, off or once");
  const op = ownerProblem(i?.owner);
  if (op) p.push(op);
  return p;
}
/**
 * The command of a switch. `once` on a job that is on: `cron run` (its next tick). On a paused job Hermes' `cron run`
 * refuses ("resume it before running") and `resume --run-now` would leave it on: a one-shot copy runs instead, a
 * minute later (`cron create <ISO time> <its text> --name alta:<chart>:<key>:once --repeat 1`: an ISO time is Hermes'
 * one-shot; "1m" would be every minute), and the job itself stays off.
 */
const autoArgs = (i, job) => i.state === "once" && !job.enabled
  ? [...pflag(i.agent), "cron", "create", new Date(Math.ceil((Date.now() + 60000) / 1000) * 1000).toISOString(), String(job.prompt ?? ""), "--name", `${job.name}:once`,
    "--repeat", "1", "--deliver", "local", ...(job.workdir ? ["--workdir", job.workdir] : [])]
  : [...pflag(i.agent), "cron", i.state === "on" ? "resume" : i.state === "off" ? "pause" : "run", job.id];

/** The label automation.set writes on the job: { jobs: { id: owner } }, or none when the input has no owner. */
const labelOf = (i, j) => { const o = ownerOf(i?.owner); return o && typeof j?.id === "string" ? { jobs: { [j.id]: o } } : {}; };
export function autoProbe(i) {
  const j = jobOf(i.agent, i.chart, i.key);
  return { job: j ? { id: j.id, name: j.name, enabled: !!j.enabled, ...(i.state === "once" && !j.enabled ? { prompt: j.prompt ?? "", workdir: j.workdir ?? null } : {}) } : null,
    ownerChange: !!j && labelsDiffer(i.agent, labelOf(i, j)) };
}
export function autoPlan(i, p) {
  const j = p?.job;
  const stateSame = !!j && ((i.state === "on" && j.enabled) || (i.state === "off" && !j.enabled));
  const already = stateSame && !p?.ownerChange;
  const home = i.agent === "main" ? "~/.hermes" : `~/.hermes/profiles/${i.agent}`;
  const verb = { on: say("Turn on", "Allumer"), off: say("Turn off", "Éteindre"), once: say("Run once", "Lancer une fois") }[i.state] ?? say("Switch", "Basculer");
  return {
    summary: `${verb.en} the automation ${i.key} on Hermes`,
    title: say(`${verb.en} ${i.key}`, `${verb.fr} ${i.key}`),
    body: !j ? say(`The automation ${i.key} is not on Hermes.`, `L'automatisation ${i.key} n'est pas sur Hermes.`)
      : already ? say(`Nothing to do: ${i.key} is already ${i.state}.`, `Rien à faire : ${i.key} est déjà ${i.state === "on" ? "allumée" : "éteinte"}.`)
      : stateSame ? say(`${i.key} is already ${i.state}: only its chart's label is written.`, `${i.key} est déjà ${i.state === "on" ? "allumée" : "éteinte"} : seule l'étiquette de son chart est écrite.`)
      : i.state === "once" ? say(`Hermes runs ${i.key} at its gateway's next tick (about a minute); it costs a model turn.`, `Hermes lance ${i.key} au prochain tour de sa gateway (environ une minute) ; ça coûte un tour de modèle.`)
      : say(`Hermes ${i.state === "on" ? "resumes" : "pauses"} the job ${i.key}.`, `Hermes ${i.state === "on" ? "reprend" : "met en pause"} la tâche ${i.key}.`),
    command: j && !stateSame ? shown(autoArgs(i, j)) : "",
    writes: !j ? [] : [...(stateSame ? [] : [`${home}/cron/jobs.json`]), ...(p?.ownerChange ? [`${home}/alta-owner.json`] : [])],
    ...(i.state === "once" ? { spends: "model" } : {}),
    reversible: i.state !== "once",
    undo: { how: i.state === "once" ? "none" : "auto", text: i.state === "once" ? say("A run once started is not taken back.", "Un lancement commencé ne se reprend pas.") : say("Switch it back.", "La rebasculer.") },
    ...(already ? { already: true } : {}),
    ...(!j ? { blocked: say(`No job for ${i.key}: create the agent first.`, `Pas de tâche pour ${i.key} : créer d'abord l'agent.`) } : {}),
  };
}
/** @param {any} i @param {import("../../lib/home.mjs").RunCtx} [ctx] */
export async function autoApply(i, { signal, log } = {}) {
  const p = autoValidate(i);
  if (p.length) return { ok: false, error: p.join("; ") };
  const j = jobOf(i.agent, i.chart, i.key);
  if (!j) return { ok: false, error: `no automation ${i.key} on Hermes` };
  const labelled = writeLabels(i.agent, labelOf(i, j));
  if (labelled) log?.(`automation ${i.key}: owner label written`);
  if ((i.state === "on" && j.enabled) || (i.state === "off" && !j.enabled)) return { ok: true, changed: labelled };
  const r = await hm(autoArgs(i, j), { signal, timeout: 60000 });
  if (!r.ok) return { ok: false, error: why(r, `hermes cron failed`) };
  // Hermes says some refusals on stdout with exit 0.
  if (/resume it before running|not found/i.test(r.out)) return { ok: false, error: r.out.trim().split("\n").pop().slice(0, 200) };
  log?.(`automation ${i.key}: ${i.state}`);
  return { ok: true };
}
export function autoCheck(i) {
  const j = jobOf(i.agent, i.chart, i.key);
  if (!j) return { ok: false };
  return { ok: (i.state === "once" ? true : i.state === "on" ? !!j.enabled : !j.enabled) && !labelsDiffer(i.agent, labelOf(i, j)) };
}

// ---------------------------------------------------------------- repair

export function repairValidate(i, manifest) {
  if (!manifest.repairs.includes(i?.kind)) return [`kind: ${manifest.repairs.join(", ")}`];
  if (i.kind === "automation.rerun") return autoValidate({ ...(i.args ?? {}), state: "once" });
  return [];
}
/**
 * service.restart and runtime.recover restart a dead gateway only: null when it may, else why not (the refusal, in
 * both languages). Reads the state file; runs nothing.
 */
function refusal(g) {
  if (!g?.known) return say("Hermes' gateway has never run here (no state file): starting it is an install, not a repair.", "La gateway de Hermes n'a jamais tourné ici (pas de fichier d'état) : la démarrer est une installation, pas une réparation.");
  if (g.alive) return say("Hermes' gateway is alive (its process runs): there is nothing to restart.", "La gateway de Hermes est en vie (son processus tourne) : il n'y a rien à redémarrer.");
  return null;
}
export function repairPlan(i, p) {
  if (i.kind === "automation.rerun") return autoPlan({ ...(i.args ?? {}), state: "once" }, p);
  const no = refusal(p?.gateway);
  return {
    summary: "Restart Hermes' gateway",
    title: say("Restart Hermes' gateway", "Redémarrer la gateway de Hermes"),
    body: say("Hermes' gateway stopped: it starts again, and every agent's schedules and channels come back. If anything is alive or busy, Hermes refuses and nothing changes.",
      "La gateway de Hermes s'est arrêtée : elle redémarre, et les horaires et messageries de chaque agent reviennent. Si quelque chose est en vie ou occupé, Hermes refuse et rien ne change."),
    command: "hermes gateway restart",
    writes: ["the gateway's login service"],
    reversible: true,
    undo: { how: "none", text: say("A restart needs no undo.", "Un redémarrage n'a pas besoin d'être défait.") },
    ...(no ? { blocked: no } : {}),
  };
}
export async function repairProbe(i) {
  if (i?.kind === "automation.rerun") return autoProbe({ ...(i.args ?? {}) });
  return { gateway: await gatewayState() };
}
/** @param {any} i @param {import("../../lib/home.mjs").RunCtx} [ctx] */
export async function repairApply(i, { signal, log } = {}) {
  if (i.kind === "automation.rerun") return autoApply({ ...(i.args ?? {}), state: "once" }, { signal, log });
  const no = refusal(await gatewayState());
  if (no) return { ok: false, error: `refused: ${no.en}` };
  const r = await hm(["gateway", "restart"], { signal, timeout: 180000 });
  if (!r.ok) return { ok: false, error: why(r, "the gateway did not restart") };
  for (let n = 0; n < 30; n++) { if ((await gatewayState()).running) return { ok: true }; await new Promise(res => setTimeout(res, 1000)); }
  return { ok: false, error: "Hermes' gateway did not come back" };
}
export async function repairCheck(i) {
  if (i.kind === "automation.rerun") return { ok: !!jobOf(i.args?.agent, i.args?.chart, i.args?.key) };
  return { ok: (await gatewayState()).running };
}

export { jobsOf };
