// The server listens to the machine's runtime (alta-runtime §3.7, RFC 0048). Every few seconds, and at each round of the
// guard job when no server runs:
//
//   1. the facts the runtime wrote down since the last time (the verb `events`) become events of the machine
//      (alta-event-0.1, source `runtime`): a turn that failed, a run that waits for a yes, an automation that ended, a
//      message an agent gave another;
//   2. the owner's caps and today's count go to the runtime (`limits.set`), which holds them between agents;
//   3. a skill an agent learned on its own is kept in the store (server/skills/learned.mjs), and once all those learned
//      before Alta listened;
//   4. an account at its limit, or signed out, has the accounts read again now, not at the next start; signed out, the
//      accounts of the machine's minds are first asked to their provider (server/system/signin-refused.mjs).
//
// ~/.local/state/alta/runtime-events.json (mode 600) keeps the number of the last fact read, per runtime, and that its earlier
// skills were read (`<runtime>.skills`). A runtime
// whose adapter answers neither verb is left alone. Nothing here throws: listening never stops the server.

import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { core } from "../lib/core.mjs";

const L = await core("runtimes/listen.ts");
const A = await core("activity/runtime.ts");

export const EVERY_MS = 3000;
const ACCOUNTS_MS = 60000;
const MAX_PAGES = 20;
/** How long before the skills learned earlier are asked for again, when the runtime did not answer. */
const SKILLS_MS = 600000;
/** A runtime that stopped never says its waits closed: a wait older than this is over. */
const WAIT_MS = 3600000;

/**
 * @param {{
 *   runtime: { machine: () => string | null, answers: (id: string, verb: string) => boolean, call: (id: string, verb: string, input: object) => any },
 *   directory: (id: string) => { of: (name: string) => any, all: () => any[] },
 *   emit: (name: string, data: object, opts: object) => any,
 *   journal: () => any[], settings: () => object, zone: () => string,
 *   skills?: { keep: (id: string, dir: any, one?: object) => Promise<boolean>, gone: (agent: string, skill: string) => void },
 *   accountChanged?: (why: { signedOut: boolean }) => any, stateFile: string, now?: () => Date,
 * }} deps
 */
export function createListener({ runtime, directory, emit, journal, settings, zone, skills, accountChanged = () => {}, stateFile, now = () => new Date() }) {
  let sent = "", accountsAt = 0, skillsAt = -Infinity, turn = null;
  /** The runtime's sessions with a run that waits for a yes: approval → its session and when it was asked. */
  const waits = new Map();

  const state = () => { try { return JSON.parse(readFileSync(stateFile, "utf8")) ?? {}; } catch { return {}; } };   // {}: the first time
  const readSeq = id => { const n = state()[id]; return Number.isSafeInteger(n) ? n : 0; };
  function keepState(key, value) {
    mkdirSync(dirname(stateFile), { recursive: true });
    const tmp = `${stateFile}.${process.pid}.tmp`;
    writeFileSync(tmp, JSON.stringify({ ...state(), [key]: value }) + "\n", { mode: 0o600 });
    renameSync(tmp, stateFile);
  }

  async function once() {
    const id = runtime.machine();
    if (!id || !runtime.answers(id, "events") || !runtime.answers(id, "limits.set")) return { events: 0 };
    const dir = directory(id);
    const who = name => { const w = dir.of(name); return w ? { space: w.space, chart: w.ref.chart, agent: w.ref.agent } : null; };
    let seq = readSeq(id), said = 0, account = false, signedOut = false;
    const changed = new Map();   // the skills that changed, each one time: the last fact of it counts
    for (let page = 0; page < MAX_PAGES; page++) {
      const r = await runtime.call(id, "events", { after: seq });
      if (r === "unknown" || !Array.isArray(r?.events)) return { events: said };
      for (const x of r.events) {
        const e = L.runtimeEvent(x);
        if (!e) continue;
        if (e.name === "approval.asked" && e.session) waits.set(e.approval, { session: e.session, at: Date.parse(e.at) });
        if (e.name === "approval.closed") waits.delete(e.approval);
        if (e.name === "turn.failed" && e.reason !== "error") { account = true; signedOut ||= e.reason === "signed-out"; }
        if (e.name === "skill.changed") changed.set(`${e.agent}/${e.skill}`, e);
        const ev = A.toEvent(id, e, who);
        if (ev && emit(ev.name, ev.data, { source: "runtime", id: ev.id, at: ev.at, space: ev.space })?.ok) said++;
      }
      if (!Number.isSafeInteger(r.last) || r.last <= seq) break;
      keepState(id, seq = r.last);
    }
    if (skills && runtime.answers(id, "skill.learned")) {
      for (const e of changed.values()) if (e.removed) skills.gone(e.agent, e.skill); else await skills.keep(id, dir, { agent: e.agent, skill: e.skill });
      if (state()[`${id}.skills`] !== true && now().getTime() - skillsAt > SKILLS_MS) {
        skillsAt = now().getTime();
        if (await skills.keep(id, dir)) keepState(`${id}.skills`, true);
      }
    }
    const agents = dir.all().map(a => ({ name: a.name, space: a.space, chart: a.ref.chart, agent: a.ref.agent }));
    const limits = A.limitsFor(journal(), agents, { runtime: id, now: now().toISOString(), tz: zone(), settings: settings(), seq });
    const key = JSON.stringify([id, limits]);
    if (key !== sent && !(await runtime.call(id, "limits.set", { limits }))?.error) sent = key;
    if (account && now().getTime() - accountsAt > ACCOUNTS_MS) { accountsAt = now().getTime(); await accountChanged({ signedOut }); }
    return { events: said };
  }

  /** One reading; two calls at once share it. */
  const listen = () => (turn ??= once().catch(e => ({ events: 0, error: String(e?.message ?? e) })).finally(() => { turn = null; }));
  return { listen, waiting: session => [...waits.values()].some(w => w.session === session && now().getTime() - w.at < WAIT_MS) };
}

let mine = null;
/** Does a session of the runtime wait for a yes, by what the runtime said? */
export const isWaiting = session => mine?.waiting(session) ?? false;
/** The listener of this machine, over the real dispatcher, journal and settings. */
export async function machineListener() {
  if (mine) return mine;
  const [R, { createLearned }, { agentDirectory }, { sessionSpaces }, { emit }, activity, { HOME }] = await Promise.all([
    import("./index.mjs"), import("../skills/learned.mjs"), import("../lib/agent-directory.mjs"), import("../sessions/index.mjs"), import("../events/emit.mjs"),
    import("../activity/activity.mjs"), import("../lib/paths.mjs")]);
  return mine ??= createListener({
    runtime: { machine: () => R.runtimeOnMachine(), answers: (id, v) => R.answers(id, v, "apply"), call: (id, v, input) => R.call(id, v, input, "apply") },
    directory: id => agentDirectory(sessionSpaces, id),
    emit, skills: createLearned({ call: (id, v, input) => R.call(id, v, input, "apply"), emit, log: line => console.error(line) }),
    journal: activity.journalEvents, settings: () => activity.readCap().settings, zone: activity.ownerTz,
    accountChanged: async ({ signedOut }) => {
      if (signedOut) await import("../system/signin-refused.mjs").then(m => m.askSignedOut());
      return (await import("../system/document.mjs")).readAccountsAtStart();
    },
    stateFile: join(HOME, ".local/state/alta/runtime-events.json"),
  });
}
