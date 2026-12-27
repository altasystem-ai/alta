// The relay of threads (RFC 0023, alta-thread-0.1 §8): a thread between two agents of one space, each turn one message
// the engine sends with the runtime's verb `send` in a session of its own (`alta-thread-<thread id>`, `threadSession`), the answer to that
// message being the next turn. The rules are the core's (core/threads/thread.ts: mayTalk, readTurnEnd, nextThread,
// closeThread, turnProblems); this file holds what only the engine knows (the instances of a space, the counts of the
// day, the pause, the turn an agent is in, the files a turn wrote) and does the work: the store, the sends, the
// limits in time, one retry, stop, pause, the closing message to the opener, the events and the result document.
//
//   createThreads({ home, caps, demo, instancesOf, send, locate, emit, writeDocument, now })
//     instancesOf(space)  → [{ chart, title?, runtime?, agents: [{ id, name?, role?, threads?, tools: string[], as? }] }]
//                           the instances installed in the space, each agent with its role in the space, its chart's
//                           `threads` entry and the tools it allows; `as`: its runtime name when it is the machine's
//                           main agent (`main`, RFC 0032), else `runtimeName(space, id)`
//     mainRoles(space) → string[]   the roles the machine's main agent holds in the space (RFC 0032); a thread to one
//                           that no instance gives work to is refused, LeadIdle
//     send({ runtime, agent, text, session, timeoutMs }, { signal }) → { ok, reply?, error? }   the runtime's `send`
//     locate({ runtime, agent }) → { home, work } | null           the agent's own folders (the runtime's `locate`)
//     emit(name, data, { space })                                   says an engine event (source `threads`)
//     writeDocument(space, doc) → { id } | null                     adds a `thread.result` document (RFC 0021); absent:
//                                                                   none is written
//     hold(space, agent, thread) → string | null                    the reason the cap of messages of the day holds a
//                                                                   turn back (alta-activity-0.1 §3); absent: none
//
// Nothing of a turn is ever logged, put in an event or a run: only in the thread's folder (store.mjs). A thread never
// moves unless the server holds the capability `ask` and the space is not paused.

import { constants, copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, realpathSync, rmSync, statSync } from "node:fs";
import { basename, dirname, isAbsolute, join, resolve, sep } from "node:path";
import { core } from "../lib/core.mjs";
import * as S from "./store.mjs";

const T = S.T;
const SP = await core("spaces/spaces.ts");

/** A refusal an agent (or a page) can read: `{ code, message }`. */
const refuse = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });
const charsOf = s => [...String(s ?? "")].length;
const day = d => d.toISOString().slice(0, 10);
const keyOf = a => `${a.chart}/${a.agent}`;
const textOf = x => (x && typeof x.en === "string" ? { en: x.en, fr: typeof x.fr === "string" ? x.fr : x.en } : undefined);
/** The words a server started without the capability gives, and a thread that cannot move. */
export const TURNED_OFF = "Threads do not run: the server was started without agent messages (--allow-ask).";
/** How long after a turn's own wait the relay gives up on it (the runtime's answer may come a little late). */
const GRACE_MS = 5000;

export function createThreads(deps = {}) {
  const home = deps.home;
  const caps = deps.caps ?? {};
  const now = deps.now ?? (() => new Date());
  const emit = deps.emit ?? (() => {});
  const instancesOf = deps.instancesOf ?? (() => []);
  const mainRoles = deps.mainRoles ?? (() => []);
  const sendTurn = deps.send;
  const locateAgent = deps.locate ?? (() => null);
  const writeDocument = deps.writeDocument ?? null;
  const hold = deps.hold ?? (() => null);
  /** Milliseconds of a turn's wait (a duration of the format); a test gives a shorter clock. */
  const msOf = deps.msOf ?? (d => (T.threadDurationS(d) ?? 1800) * 1000);
  const graceMs = deps.graceMs ?? GRACE_MS;
  const running = new Set();        // thread ids being driven
  const inflight = new Map();       // thread id → AbortController of the turn being sent
  const turnsOf = new Map();        // "<space>|<chart>/<agent>" → the threads whose turns that agent is answering now
  const pending = new Set();        // the promises of the drives (tests wait for them: idle())
  const moving = () => caps.ask === true && !deps.demo;

  // ------------------------------------------------------------ the space, as the engine sees it

  /** The agents of a space: [{ space, chart, agent, role?, threads?, tools, name, runtime }]. */
  function agentsOf(space) {
    const out = [];
    for (const i of instancesOf(space) ?? []) for (const a of i.agents ?? []) {
      out.push({ space, chart: i.chart, agent: a.id, ...(a.role ? { role: a.role } : {}), ...(a.threads ? { threads: a.threads } : {}), ...(typeof a.as === "string" ? { as: a.as } : {}),
        tools: a.tools ?? [], name: textOf(a.name) ?? { en: a.id, fr: a.id }, runtime: i.runtime ?? null });
    }
    return out;
  }
  /** The agent's name in the runtime: `main` for the machine's main agent (RFC 0032), else its runtime name. */
  const runtimeOf = a => a.as ?? SP.runtimeName(a.space, a.agent);
  const find = (space, ref) => agentsOf(space).find(a => a.chart === ref.chart && a.agent === ref.agent) ?? null;

  /** The agent of the caller's instance: the checked `as`, else the only one of its chart that allows `tool`. */
  function caller(ctx, tools) {
    if (!ctx.space) throw refuse("NoSpace", "a chart of the machine scope has no space: a thread is between agents of one space");
    const mine = agentsOf(ctx.space).filter(a => a.chart === ctx.chart);
    if (!mine.length) throw refuse("NoInstance", `the chart ${ctx.chart} has no instance in this space`);
    if (ctx.agent) {
      const a = mine.find(x => x.agent === ctx.agent);
      if (!a) throw refuse("NoAgent", `${ctx.chart} has no agent ${ctx.agent}`);
      return a;
    }
    const allowed = mine.filter(a => tools.some(t => a.tools.includes(t)));
    if (allowed.length === 1) return allowed[0];
    throw refuse("AgentAmbiguous", `several agents of ${ctx.chart} may call this tool: say which one with as (${allowed.map(a => a.agent).join(", ") || "none allows it"})`);
  }

  /** The chain of agents of the threads above `parentId` (its two sides, then theirs). */
  function chainOf(space, parentId) {
    const out = [];
    for (let id = parentId, n = 0; id && n < 4; n++) {
      const t = S.readThread(space, id, home);
      if (!t) break;
      out.push(keyOf(t.from), keyOf(t.to));
      id = t.parent;
    }
    return [...new Set(out)];
  }

  /** What the engine counts for a thread from `from` to `to` (TalkFacts of mayTalk). */
  function factsOf(space, from, to, task) {
    const all = S.listThreads(space, home);
    const today = day(now());
    const waiting = all.filter(t => t.state === "waiting");
    const inIt = (t, a) => keyOf(t.from) === keyOf(a) || keyOf(t.to) === keyOf(a);
    // An agent may answer in several threads at once, and nothing says which one it opens this one from: the deepest
    // counts, so that a thread never looks less deep than it is.
    const parent = [...(turnsOf.get(`${space}|${keyOf(from)}`) ?? [])].map(id => S.readThread(space, id, home)).filter(Boolean).sort((a, b) => b.depth - a.depth)[0] ?? null;
    return {
      ...(task !== undefined ? { task } : {}),
      depth: parent ? parent.depth + 1 : 0,
      ...(parent ? { chain: chainOf(space, parent.id), parent: parent.id } : {}),
      openedToday: all.filter(t => keyOf(t.from) === keyOf(from) && t.opened.startsWith(today)).length,
      openFrom: waiting.filter(t => inIt(t, from)).length,
      openTo: waiting.filter(t => inIt(t, to)).length,
      spaceToday: all.filter(t => t.opened.startsWith(today)).length,
      paused: S.isPaused(space, home),
    };
  }

  /** The agent a `to` of thread.open names in the space, or a refusal with every reason. */
  function receiver(space, from, to, task) {
    const peer = T.parseTo(to);
    if (!peer) throw refuse("BadTo", "to: role:<role>, <chart> or <chart>/<agent>");
    const named = agentsOf(space).filter(a => T.peerMatches(peer, a) && !(a.chart === from.chart && a.agent === from.agent));
    if (!named.length) {
      // The role is held by the machine's main agent, whose work no instance gives it (RFC 0032 §4): nothing reaches it.
      if (peer.role && mainRoles(space).includes(peer.role))
        throw refuse("LeadIdle", `the ${peer.role} of this space is the machine's main agent, and its directing is off: the owner turns it on; nothing was sent`);
      throw refuse("NoPeer", `no agent of this space is ${to}`);
    }
    const talks = named.map(a => ({ a, talk: T.mayTalk(from, a, factsOf(space, from, a, task)) }));
    const ok = talks.filter(x => x.talk.ok);
    if (ok.length === 1) return ok[0];
    if (ok.length > 1) throw refuse("PeerAmbiguous", `${to} names several agents: name one (${ok.map(x => keyOf(x.a)).join(", ")})`);
    const { talk } = talks[0];
    throw refuse(talk.reasons[0].reason, talk.reasons.map(r => r.message).join("; "), { problems: talk.reasons });
  }

  // ------------------------------------------------------------ files

  /** The agent's own folders (home, work), real paths; empty when the runtime does not say. */
  function foldersOf(a) {
    const l = locateAgent({ runtime: a.runtime, agent: runtimeOf(a) });
    return [l?.home, l?.work].filter(p => typeof p === "string" && isAbsolute(p) && existsSync(p)).map(p => realpathSync(p));
  }
  const workOf = a => {
    const l = locateAgent({ runtime: a.runtime, agent: runtimeOf(a) });
    return typeof l?.work === "string" && isAbsolute(l.work) ? l.work : null;
  };

  /** The files an opener gives: each a regular file inside its own folders, 25 MB in all. */
  function givenFiles(a, files) {
    if (files === undefined) return [];
    if (!Array.isArray(files) || files.some(f => typeof f !== "string" || !f)) throw refuse("BadFiles", "files: a list of paths");
    if (files.length > T.ENGINE_LIMITS.turnFiles) throw refuse("TooManyFiles", `files: ${T.ENGINE_LIMITS.turnFiles} at most`);
    const roots = foldersOf(a);
    if (files.length && !roots.length) throw refuse("NoFolders", "the runtime does not say where this agent's folders are: no file can be given");
    let bytes = 0;
    const out = [];
    for (const f of files) {
      let real;
      try { real = realpathSync(isAbsolute(f) ? f : resolve(roots.at(-1), f)); } catch { throw refuse("BadFiles", `${f}: no such file`); }
      if (!roots.some(r => real === r || real.startsWith(r + sep))) throw refuse("BadFiles", `${f}: not in the agent's own folders`);
      const st = statSync(real);
      if (!st.isFile()) throw refuse("BadFiles", `${f}: not a file`);
      bytes += st.size;
      out.push(real);
    }
    if (bytes > T.ENGINE_LIMITS.threadBytes) throw refuse("TooLarge", "files: 25 MB per thread at most");
    return out;
  }
  /** A file name kept in a thread's folder: its base name, made unique. */
  const uniqueName = (taken, name) => {
    const clean = basename(name).replace(/[\u0000-\u001f/\\]/g, "_").slice(0, 200) || "file";
    let n = clean, i = 2;
    while (taken.has(n)) n = `${i++}-${clean}`;
    taken.add(n);
    return n;
  };
  /** The files of a folder: its own, never what a link there points at. */
  const filesOfDir = d => { try { return readdirSync(d).filter(f => lstatSync(join(d, f)).isFile()); } catch { return []; } };
  const bytesOf = dir => { let b = 0; const walk = d => { for (const f of (() => { try { return readdirSync(d); } catch { return []; } })()) { const p = join(d, f); const st = statSync(p); if (st.isDirectory()) walk(p); else b += st.size; } }; walk(dir); return b; };

  // An agent writes in its working folder as it likes, a link included; the relay runs with the owner's rights. So what
  // the relay writes there goes only into folders that are really there, onto no link, and what it takes from there is
  // only the agent's own files.
  /** The folder `rel` under `root`, made when absent; a link (or a file) in its place is taken away first. */
  function ownFolder(root, rel) {
    let at = root;
    for (const part of rel.split("/")) {
      at = join(at, part);
      let st = null;
      try { st = lstatSync(at); } catch { /* not there: made below */ }
      if (st && !st.isDirectory()) rmSync(at, { force: true });
      if (!st?.isDirectory()) mkdirSync(at, { mode: 0o700 });
    }
    return at;
  }
  /** Is this folder still the one the relay made, no part of its path turned into a link? */
  const isOwn = d => { try { return realpathSync(d) === d; } catch { return false; } };
  /** Copies a file to `to`, in place of what is there; a link there is replaced, never followed. */
  function put(src, to) {
    try { rmSync(to, { force: true }); copyFileSync(src, to, constants.COPYFILE_EXCL); } catch { /* a file may be missing */ }
  }

  /** Copies what a side needs into its own working folder: <work>/threads/<id>/ (turns, files, the result folder). */
  function shareWith(t, a) {
    const work = workOf(a);
    if (!work) return null;
    mkdirSync(work, { recursive: true, mode: 0o700 });
    const here = ownFolder(realpathSync(work), `threads/${t.id}`);
    const dir = S.threadDir(t.space, t.id, home);
    ownFolder(here, "turns");
    for (const x of t.turns) {
      put(join(dir, "turns", `${x.n}.md`), join(here, "turns", `${x.n}.md`));
      for (const f of x.files ?? []) { ownFolder(here, dirname(f)); put(join(dir, f), join(here, f)); }
    }
    ownFolder(here, "result");
    return here;
  }

  // ------------------------------------------------------------ the words of a message

  function roleWords(a) {
    if (a.role === SP.LEAD_ROLE) return "the lead agent of the space";
    if (a.role) return `the agent with the role ${a.role} in the space`;
    return "a member of the space";
  }
  function message(t, side, here, retry) {
    const other = t[side === "from" ? "to" : "from"];
    const writer = find(t.space, other) ?? { ...other, name: { en: other.agent, fr: other.agent } };
    const me = find(t.space, t[side]);
    const task = t.task ? (find(t.space, t.to)?.threads?.tasks ?? []).find(k => k.name === t.task) : undefined;
    const n = t.turns.length + 1;
    const last = t.turns.at(-1);
    const words = S.readTurns(t, home).turns.at(-1)?.text ?? "";
    const files = t.turns.flatMap(x => x.files ?? []);
    const lines = [
      `A thread of the space ${t.space}, relayed by Alta (${t.id}). ${T.PEER_WORDS}`,
      "",
      `From: ${writer.name.en} (${keyOf(writer)}), ${roleWords(writer)}.`,
      `Subject: ${t.subject}`,
    ];
    if (task) lines.push(`Task: ${task.title.en} (${task.name}). The result is ${task.result === "files" ? `files written in ${here ? join(here, "result") : "the thread's result folder"}` : "a note of 500 characters at most"}.`);
    lines.push(n >= t.limits.turns ? `This answer is turn ${n}, the last of the thread: it closes after it.` : `This answer is turn ${n} of ${t.limits.turns} at most.`);
    if (here) lines.push(`Earlier turns: ${join(here, "turns")}/<n>.md`);
    if (here && files.length) lines.push(`Files given: ${files.map(f => join(here, f)).join(", ")}`);
    lines.push("", `--- turn ${last?.n ?? 0} (${keyOf(writer)})`, words, "---", "");
    const receiver = side === "to";
    lines.push("End the answer with one line of JSON:",
      `- nothing, or {"thread":"reply"}: the answer goes to ${writer.name.en}, who answers in the next turn`,
      `- {"thread":"done","note":"…"}: the thread closes with its result${t.kind === "task" ? (receiver ? (task?.result === "files" ? ", once a file is in the result folder: every file there is the result" : "") : " (only the agent that takes the task says it)") : ""}`);
    if (receiver) lines.push(`- {"thread":"declined","note":"…"}: this work or question is not for ${me?.name.en ?? t[side].agent}`);
    lines.push(`- {"refused":"why"}: it must not be done`);
    if (retry) lines.push("", `The previous answer was not kept: ${retry}. Answer again.`);
    return lines.join("\n");
  }
  function closingMessage(t, here) {
    const r = t.result;
    const lines = [
      `The thread ${t.id} of the space ${t.space} closed: ${r.state}. ${T.PEER_WORDS}`,
      `Subject: ${t.subject}`,
      ...(t.task ? [`Task: ${t.task}`] : []),
      ...(r.note ? [`Note: ${r.note}`] : []),
      ...(r.files?.length && here ? [`Files: ${r.files.map(f => join(here, f)).join(", ")}`] : []),
      ...(here ? [`Every turn: ${join(here, "turns")}/<n>.md`] : []),
      "This answer is kept and goes to nobody.",
    ];
    return lines.join("\n");
  }

  // ------------------------------------------------------------ the next turn

  async function sendTimed(t, a, text) {
    const ms = msOf(t.limits.timeout);
    const ctl = new AbortController();
    inflight.set(t.id, ctl);
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; ctl.abort(); }, ms + graceMs);
    timer.unref?.();
    const started = Date.now();
    try {
      const r = await Promise.race([
        Promise.resolve().then(() => sendTurn({ runtime: a.runtime, agent: runtimeOf(a), text, session: T.threadSession(t.id), timeoutMs: ms }, { signal: ctl.signal })),
        new Promise(res => ctl.signal.addEventListener("abort", () => res({ ok: false, error: timedOut ? "timed out" : "stopped" }), { once: true })),
      ]);
      const took = Date.now() - started;
      return { ...(r ?? { ok: false, error: "no answer" }), ms: took, expired: timedOut || (!r?.ok && took >= ms) };
    } catch (e) {
      return { ok: false, error: String(e?.message ?? e), ms: Date.now() - started, expired: timedOut };
    } finally { clearTimeout(timer); inflight.delete(t.id); }
  }

  /** Closes a thread for a reason the engine saw (expired, failed, stopped) and does what follows a close. */
  async function closeWith(id, space, state, reason) {
    const t = S.readThread(space, id, home);
    if (!t || t.state !== "waiting") return t;
    const closed = T.closeThread(t, state, now().toISOString(), reason);
    S.writeThread(closed, home);
    inflight.get(id)?.abort();
    await finish(closed, reason);
    return closed;
  }

  /** What follows a close: the event, the document of a thread done, the last message to the opener. */
  async function finish(t, reason) {
    let document;
    if (t.result.state === "done" && typeof writeDocument === "function") {
      const body = [t.result.note ?? "", ...(t.result.files ?? []).map(f => `- ${join(S.threadDir(t.space, t.id, home), f)}`)].filter(Boolean).join("\n") || t.subject;
      try { document = (await writeDocument(t.space, { title: t.subject, kind: "thread.result", source: "thread", by: "engine", thread: t.id, body }))?.id; } catch { /* no document: the thread closes without it */ }
    }
    const ms = Date.parse(t.closed) - Date.parse(t.opened);
    const cut = typeof reason === "string" && reason ? [...reason].slice(0, T.ENGINE_LIMITS.reason).join("") : undefined;
    emit("thread.closed", { thread: t.id, result: t.result.state, turns: t.turns.length, ...(t.task ? { task: t.task } : {}), from: keyOf(t.from), to: keyOf(t.to),
      ...(Number.isFinite(ms) && ms >= 0 ? { ms } : {}), ...(cut ? { reason: cut } : {}), ...(typeof document === "string" ? { document } : {}) }, { space: t.space });
    // The opener hears how it ended, unless it closed the thread itself, the owner stopped it, or nothing may move.
    const byOpener = t.turns.at(-1)?.by === "from" && ["done", "refused"].includes(t.result.state);
    const opener = find(t.space, t.from);
    if (byOpener || t.result.state === "stopped" || !opener || !moving() || S.isPaused(t.space, home)) return;
    const here = shareWith(t, opener);
    if (here) for (const f of t.result.files ?? []) put(join(S.threadDir(t.space, t.id, home), f), join(here, f));
    const r = await sendTimed(t, opener, closingMessage(t, here));
    if (r.ok && !T.secretProblem(r.reply)) S.writeTurn(t.space, t.id, "close", String(r.reply ?? "").slice(0, T.ENGINE_LIMITS.turnChars), home);
  }

  /** One turn of the side the thread waits for: sent, answered, kept (one retry), or the thread closes. */
  async function step(space, id) {
    let t = S.readThread(space, id, home);
    if (!t || t.state !== "waiting" || !moving() || S.isPaused(space, home)) return false;
    const side = t.waiting;
    const a = find(space, t[side]);
    if (!a) { await closeWith(id, space, "stopped", `${keyOf(t[side])} is no longer installed in the space`); return false; }
    const here = shareWith(t, a);
    const resultDir = here ? join(here, "result") : null;
    const task = t.task ? (find(space, t.to)?.threads?.tasks ?? []).find(k => k.name === t.task) : undefined;
    // The agent, or the space, reached its cap of messages for the day: the turn is not sent and the thread stops.
    const held = hold(space, keyOf(a), id);
    if (held) { await closeWith(id, space, "stopped", held); return false; }
    let problem = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      const key = `${space}|${keyOf(a)}`;
      const turns = turnsOf.get(key) ?? new Set();
      turnsOf.set(key, turns.add(id));
      let r;
      try { r = await sendTimed(t, a, message(t, side, here, problem)); } finally { turns.delete(id); }
      t = S.readThread(space, id, home);
      if (!t || t.state !== "waiting") return false;   // stopped while the agent was answering: its answer is dropped
      if (!moving()) return false;
      if (!r.ok) {
        if (r.expired) { await closeWith(id, space, "expired", `no answer within ${t.limits.timeout}`); return false; }
        problem = "the agent did not answer";
        continue;
      }
      const end = T.readTurnEnd(r.reply);
      const body = end.body;
      const issues = [];
      if (end.end === "invalid") issues.push(end.problem);
      if (end.end === "reply" && !body.trim()) issues.push("an answer that goes to the other agent says something");
      if (charsOf(body) > T.ENGINE_LIMITS.turnChars) issues.push(`${T.ENGINE_LIMITS.turnChars} characters at most`);
      const secret = T.secretProblem(body) ?? T.secretProblem(end.note) ?? T.secretProblem(end.reason);
      if (secret) issues.push(secret);
      // The folder is this thread's alone: a draft shown in an earlier turn, or corrected since, is its result too.
      const written = resultDir && side === "to" && isOwn(resultDir) ? filesOfDir(resultDir) : [];
      const taken = new Set();
      const names = written.map(f => ({ src: join(resultDir, f), name: uniqueName(taken, f) }));
      let res = null;
      if (!issues.length) {
        const at = now().toISOString();
        res = T.nextThread(t, side, end, { at, ms: Math.min(r.ms, 48 * 3600 * 1000), chars: charsOf(body), resultFiles: names.map(x => `result/${x.name}`) }, task);
        if (res.problems) issues.push(...res.problems);
      }
      if (issues.length) { problem = issues.join("; "); continue; }
      // Kept: the result's files, the words, the header.
      const dir = S.threadDir(space, id, home);
      if (res.thread.result?.state === "done" && names.length) {
        if (bytesOf(dir) + names.reduce((b, x) => b + statSync(x.src).size, 0) > T.ENGINE_LIMITS.threadBytes) { problem = "the result's files pass 25 MB"; continue; }
        mkdirSync(join(dir, "result"), { recursive: true, mode: 0o700 });
        for (const x of names) { copyFileSync(x.src, join(dir, "result", x.name)); }
      }
      const n = res.thread.turns.length;
      S.writeTurn(space, id, n, body, home);
      S.writeThread(res.thread, home);
      emit("thread.answered", { thread: id, by: keyOf(a), turn: n, ms: res.thread.turns.at(-1).ms ?? 0 }, { space });
      if (res.thread.state === "closed") { await finish(res.thread, end.end === "refused" ? end.reason : undefined); return false; }
      return true;
    }
    await closeWith(id, space, "failed", problem ?? "the agent did not answer");
    return false;
  }

  /** Moves a thread turn after turn until it closes, is paused or the server may no longer move it. One drive per thread. */
  function drive(space, id) {
    if (running.has(id) || !moving()) return Promise.resolve();
    running.add(id);
    const p = (async () => {
      // A thread never stops the server; one that cannot be moved (a file unreadable, a full disk) is closed, not left waiting.
      try { while (await step(space, id)); } catch (e) { try { await closeWith(id, space, "failed", `the turn could not be kept (${e?.code ?? e?.name ?? "error"})`); } catch { /* moved again at the next start */ } } finally { running.delete(id); }
    })();
    pending.add(p);
    p.finally(() => pending.delete(p));
    return p;
  }

  // ------------------------------------------------------------ what the tools, the routes and the server call

  /** thread.open { to, subject, text, task?, files? } from the caller of ctx: { thread } or a refusal. */
  function open(ctx, args = {}) {
    if (!moving()) throw refuse("TurnedOff", TURNED_OFF);
    const from = caller(ctx, ["thread.open"]);
    if (!from.tools.includes("thread.open")) throw refuse("NotAllowed", `${keyOf(from)} does not allow thread.open`);
    const problems = T.turnProblems(args.text, Array.isArray(args.files) ? args.files : [], args.subject ?? "");
    if (problems.length) throw refuse("BadTurn", problems.join("; "), { problems });
    if (args.task !== undefined && (typeof args.task !== "string" || !T.TASK_NAME.test(args.task))) throw refuse("BadTask", "task: the name of a task the receiver takes");
    const { a: to, talk } = receiver(ctx.space, from, args.to, args.task);
    const facts = factsOf(ctx.space, from, to, args.task);
    const given = givenFiles(from, args.files);
    const at = now().toISOString();
    const id = S.newThreadId();
    const dir = S.threadDir(ctx.space, id, home);
    const taken = new Set();
    const files = given.map(src => ({ src, rel: `files/1/${uniqueName(taken, src)}` }));
    const t0 = {
      schema: T.THREAD_SCHEMA, id, space: ctx.space, kind: talk.kind, ...(talk.kind === "task" ? { task: args.task } : {}),
      subject: args.subject.trim(), from: { chart: from.chart, agent: from.agent }, to: { chart: to.chart, agent: to.agent },
      ...(facts.parent ? { parent: facts.parent } : {}), depth: facts.depth, state: "waiting", waiting: "from",
      limits: { turns: talk.limits.turns, timeout: talk.limits.timeout }, turns: [], opened: at,
    };
    const next = T.nextThread(t0, "from", { end: "reply", body: args.text }, { at, chars: charsOf(args.text), files: files.map(f => f.rel) });
    if (next.problems) throw refuse("BadTurn", next.problems.join("; "));
    for (const f of files) { mkdirSync(join(dir, "files", "1"), { recursive: true, mode: 0o700 }); copyFileSync(f.src, join(dir, f.rel)); }
    S.writeTurn(ctx.space, id, 1, args.text, home);
    S.writeThread(next.thread, home);
    emit("thread.opened", { thread: id, from: keyOf(from), to: keyOf(to), kind: talk.kind, ...(talk.kind === "task" ? { task: args.task } : {}), depth: facts.depth, ...(facts.parent ? { parent: facts.parent } : {}) }, { space: ctx.space });
    emit("thread.answered", { thread: id, by: keyOf(from), turn: 1, ...(files.length ? { files: files.length } : {}) }, { space: ctx.space });
    drive(ctx.space, id);
    return { thread: id };
  }

  /** thread.read { thread? } from the caller of ctx: its peers and its threads, or one thread it is part of. */
  function read(ctx, args = {}) {
    const me = caller(ctx, ["thread.open", "thread.read"]);
    const mine = t => keyOf(t.from) === keyOf(me) || keyOf(t.to) === keyOf(me);
    if (args.thread !== undefined) {
      const t = S.readThread(ctx.space, args.thread, home);
      if (!t || !mine(t)) throw refuse("NoThread", `no thread ${args.thread} of ${keyOf(me)}`);
      return { thread: t, turns: S.readTurns(t, home).turns.map(({ n, by, at, text }) => ({ n, by, at, text })) };
    }
    const peers = agentsOf(ctx.space).filter(a => a.chart !== me.chart && T.mayTalk(me, a).ok).map(a => ({
      to: keyOf(a), name: a.name, ...(a.role ? { role: a.role } : {}),
      tasks: (a.threads?.tasks ?? []).map(k => ({ name: k.name, title: k.title, ...(k.summary ? { summary: k.summary } : {}), result: k.result })),
    }));
    const threads = S.listThreads(ctx.space, home).filter(mine).slice(0, 50).map(t => ({
      id: t.id, with: keyOf(keyOf(t.from) === keyOf(me) ? t.to : t.from), subject: t.subject, ...(t.task ? { task: t.task } : {}), state: t.state, turns: t.turns.length, ...(t.result ? { result: t.result } : {}),
    }));
    return { peers, threads, ...(S.isPaused(ctx.space, home) ? { paused: true } : {}), ...(!moving() ? { running: false } : {}) };
  }

  /**
   * The threads of a space for the owner: { threads, counts: { waiting, today, stopped, paused } }.
   * @param {{ space?: string, state?: string, n?: number }} [opts]
   */
  function list({ space = SP.DEFAULT_SPACE, state, n = 50 } = {}) {
    const all = S.listThreads(space, home);
    const today = day(now());
    const counts = {
      waiting: all.filter(t => t.state === "waiting").length,
      today: all.filter(t => t.opened.startsWith(today)).length,
      stopped: all.filter(t => t.result?.state === "stopped" && t.closed?.startsWith(today)).length,
      paused: S.isPaused(space, home),
    };
    return { threads: all.filter(t => !state || t.state === state).slice(0, n), counts };
  }

  /** One thread and the words of its turns, for the owner. */
  function get(id) {
    const t = S.findThread(id, home);
    if (!t) return null;
    return { thread: t, turns: S.readTurns(t, home).turns.map(({ n, by, at, text }) => ({ n, by, at, text })) };
  }

  /** The owner stops a thread: closed as `stopped`, its turn in flight dropped. */
  async function stop(id, reason = "stopped by the owner") {
    const t = S.findThread(id, home);
    if (!t) throw refuse("NoThread", `no thread ${id}`, { status: 404 });
    if (t.state !== "waiting") return t;
    return closeWith(id, t.space, "stopped", reason);
  }
  /** Removing an instance (or a space: chart undefined) stops its waiting threads. */
  async function stopInstance(space, chart, reason = `${chart ?? "the space"} is being removed`) {
    const out = [];
    for (const t of S.listThreads(space, home)) {
      if (t.state !== "waiting" || (chart !== undefined && t.from.chart !== chart && t.to.chart !== chart)) continue;
      out.push((await closeWith(t.id, space, "stopped", reason))?.id);
    }
    return out.filter(Boolean);
  }
  const stopSpace = (space, reason = "the space is being removed") => stopInstance(space, undefined, reason);

  /** The owner pauses or resumes the threads of a space; resuming moves its waiting threads again. */
  function pause(space, paused) {
    if (!SP.isSpaceId(space)) throw refuse("BadSpace", "space: a space id", { status: 400 });
    S.setPaused(space, !!paused, home, now().toISOString());
    if (!paused) resumeSpace(space);
    return { space, paused: !!paused };
  }
  function resumeSpace(space) {
    for (const t of S.listThreads(space, home)) if (t.state === "waiting") drive(space, t.id);
  }
  /** After a start: the waiting threads move again (their turn is sent again), the old closed ones are archived. */
  function resume() {
    if (deps.demo) return;
    for (const s of S.spacesWithThreads(home)) { S.archiveOld(s, home, now()); if (moving() && !S.isPaused(s, home)) resumeSpace(s); }
  }
  const sweep = () => deps.demo ? [] : S.spacesWithThreads(home).flatMap(s => S.archiveOld(s, home, now()));
  /** Resolves once no thread is being moved (tests). */
  async function idle() { while (pending.size) await Promise.allSettled([...pending]); }

  return { open, read, list, get, stop, stopInstance, stopSpace, pause, resume, sweep, idle, drive };
}
