// Looks at the sources the owner chose to follow and writes what is new as notes in the inbox of the memory:
//   - the recordings of the Plaud account whose transcript is ready, one note a recording (inbox/plaud/);
//   - the sessions of Claude Code on this machine, one note a session and a day, once the day is over
//     (inbox/claude-code/): what the owner typed and what Claude answered, never the output of a tool;
//   - the inbox itself: a file dropped there since the last look counts as an arrival.
// When something arrived, the event `sources.arrived` is said: the flow import-sources starts on it and reads the
// inbox; when the event could not be said, the next look says it. What was taken is remembered in state/follow.json, so nothing is written twice. Nothing is changed in the
// Plaud account or in the folders of Claude Code: they are only read.
import { existsSync, readdirSync, readFileSync, statSync, utimesSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join } from "node:path";
import { done, emit, folder, line, locked, memoryHome, now, plaud, readJsonOr, sha, spaceOf, step, transcribePlaud, writeJson, writeText } from "./lib.mjs";
import { writeView } from "./view.mjs";
import { madeOn } from "./plaud-day.mjs";
import { sessionDays } from "./sessions.mjs";

/** The most recordings and the most session days taken at one look; the rest comes at the next one (FLOW_FOLLOW_MOST names another count, for a first small lot). */
const MOST = Math.max(1, Math.min(5000, Math.floor(Number(process.env.FLOW_FOLLOW_MOST)) || 200));
const FOLLOWED = ["plaud", "claude-code"];

/** The line of a note that says which voices were named by hand in Plaud, and the label each had before. */
const named = renamed => { const l = Object.entries(renamed ?? {}); return l.length ? `\n\nVoices named in Plaud: ${l.map(([name, was]) => `${name} (${was})`).join(", ")}.` : ""; };

const input = step();
const out = folder(input.writes.followed);
const home = folder(memoryHome(input));
const inbox = folder(join(home, "inbox"));
const file = join(home, "state/follow.json");

const day = ms => { const d = new Date(ms); return isNaN(d) ? undefined : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
/** A name a file can have on every disk. */
const fileName = s => line(String(s).replace(/[\/\\:*?"<>|\u0000-\u001f]+/g, " "), 80).replace(/^\.+/, "") || "untitled";

/** The files of the inbox, as a mark that changes when one is added or changed (hidden files and links left out). */
function inboxMark(dir, depth = 6, acc = []) {
  let entries = [];
  try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return acc; }
  for (const e of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (e.name.startsWith(".") || e.isSymbolicLink()) continue;
    const p = join(dir, e.name);
    if (e.isDirectory() && depth > 0) inboxMark(p, depth - 1, acc);
    else if (e.isFile()) { const s = statSync(p); acc.push(`${p}\t${s.size}\t${Math.round(s.mtimeMs)}`); }
  }
  return acc;
}

/** The recordings of the Plaud account, newest first as Plaud gives them: `{ list }` or `{ why }`. */
function plaudList() {
  const list = [];
  let cursor;
  for (let page = 0; page < 50; page++) {
    const r = plaud(["recordings", "list", "--limit", "100", ...(cursor ? ["--cursor", String(cursor)] : [])]);
    if (r.why) return { why: r.why };
    for (const x of Array.isArray(r.json.recordings) ? r.json.recordings : []) if (typeof x?.file_id === "string") list.push(x);
    cursor = r.json.next_cursor;
    if (!cursor) break;
  }
  return { list };
}

function followPlaud(state) {
  const s = state.sources.plaud, kept = (state.plaud ??= {});
  const got = plaudList();
  s.checked = now();
  if (got.why) { s.problem = got.why; return 0; }
  delete s.problem;
  let wrote = 0, waiting = 0;
  for (const r of got.list) {
    if (kept[r.file_id]) continue;
    // Plaud gives a state to few recordings: 1 when its work is done, another number while it works or when it failed,
    // and none at all for most, which have their transcript. Only another number waits; reading says the rest.
    if (r.file_task_status != null && r.file_task_status !== 1) { waiting++; continue; }
    if (wrote >= MOST) { waiting++; continue; }
    const t = transcribePlaud({ id: r.file_id, ready: true });
    if (t.why) {
      // No word heard, no transcript: not asked again. Anything else (the network, the session) is tried at the next look.
      // A recording of the last day may still be on its way: it waits. An older one is not asked again.
      const fresh = Date.now() - (Number(r.created_at_ms) || 0) < 24 * 60 * 60_000;
      if (!/no word|no transcript/.test(t.why.en)) s.problem = t.why;
      else if (fresh) waiting++;
      else kept[r.file_id] = { at: now(), empty: true };
      continue;
    }
    const name = line(r.name ?? "", 120) || "Recording", minutes = Math.max(1, Math.round((Number(r.duration_ms) || 0) / 60_000));
    const d = madeOn(name, day(Number(r.created_at_ms)) ?? now().slice(0, 10));
    // A day that is known leads the file's name, where the archive reads it. A day that is not is the file's own date,
    // which the archive keeps as unsure (`dated: "file"`).
    const path = join(inbox, "plaud", `${d.sure ? `${d.day} ` : ""}${fileName(d.sure ? name : name.replace(/\d/g, " "))} ${sha(r.file_id).slice(0, 6)}.md`);
    writeText(path, `# ${name}\n\nA recording ${d.sure ? `of ${d.day}` : `whose day is not known (it reached the Plaud account on ${d.day})`}, ${minutes} min, ${t.speakers} ${t.speakers > 1 ? "voices" : "voice"}, put into words by Plaud.${named(t.renamed)}\n\n${t.text}\n`);
    if (!d.sure) { const at = new Date(`${d.day}T12:00:00`); utimesSync(path, at, at); }
    kept[r.file_id] = { at: now() };
    wrote++;
  }
  s.kept = Object.values(kept).filter(k => !k.empty).length;
  s.waiting = waiting;
  if (wrote) s.arrived = now();
  return wrote;
}

function followClaudeCode(state) {
  const s = state.sources["claude-code"], kept = (state.sessions ??= {});
  const root = process.env.FLOW_CLAUDE_PROJECTS ?? join(homedir(), ".claude/projects");
  s.checked = now();
  if (!existsSync(root)) { s.problem = { en: "Claude Code has no session on this machine (~/.claude/projects)", fr: "Claude Code n'a aucune session sur cette machine (~/.claude/projects)" }; return 0; }
  delete s.problem;
  const today = day(Date.now());
  let wrote = 0, waiting = 0;
  for (const project of readdirSync(root, { withFileTypes: true }).filter(e => e.isDirectory() && !e.isSymbolicLink())) {
    let names = [];
    try { names = readdirSync(join(root, project.name)).filter(n => n.endsWith(".jsonl")).sort(); } catch { continue; }
    for (const n of names) {
      const path = join(root, project.name, n), id = basename(n, ".jsonl"), st = statSync(path);
      // A session read whole once and not changed since is not opened again.
      if (kept[id]?.size === st.size && kept[id]?.whole) continue;
      if (st.size > 256 * 1024 * 1024) { kept[id] = { size: st.size, whole: true, days: kept[id]?.days ?? [] }; continue; }
      let days;
      try { days = sessionDays(readFileSync(path, "utf8"), day); } catch { continue; }
      const before = new Set(kept[id]?.days ?? []);
      let open = false;
      for (const d of days) {
        if (before.has(d.day)) continue;
        if (d.day >= today) { open = true; continue; }
        if (wrote >= MOST) { open = true; waiting++; continue; }
        if (d.typed >= 2 && d.chars >= 200) {
          writeText(join(inbox, "claude-code", `${d.day} ${fileName(d.project || project.name)} ${id.slice(0, 8)}.md`),
            `# ${d.title}\n\nA session of Claude Code of ${d.day}${d.project ? `, in the folder ${d.project}` : ""}.\n\n${d.text}\n`);
          wrote++;
        }
        before.add(d.day);
      }
      kept[id] = { size: st.size, whole: !open, days: [...before] };
    }
  }
  s.kept = Object.values(kept).reduce((n, k) => n + (k.days?.length ?? 0), 0);
  s.waiting = waiting;
  if (wrote) s.arrived = now();
  return wrote;
}

const result = await locked(home, async () => {
  const state = readJsonOr(file, undefined) ?? { schema: "memory-wiki.follow/1", sources: {} };
  state.sources ??= {};
  for (const id of FOLLOWED) state.sources[id] ??= { on: false };
  state.sources.inbox ??= { on: true };
  // A person who starts the flow chooses; a start by the hour gives nothing and the choice is kept.
  if (Array.isArray(input.inputs?.sources)) for (const id of FOLLOWED) state.sources[id].on = input.inputs.sources.includes(id);
  const wrote = { plaud: state.sources.plaud.on ? followPlaud(state) : 0, "claude-code": state.sources["claude-code"].on ? followClaudeCode(state) : 0 };
  const mark = sha(inboxMark(inbox).join("\n")), dropped = mark !== (state.sources.inbox.mark ?? sha(""));
  state.sources.inbox.checked = now();
  if (dropped) { state.sources.inbox.mark = mark; state.sources.inbox.arrived = now(); }
  state.at = now();
  writeJson(file, state);
  return { wrote, dropped, sources: state.sources };
});

const total = result.wrote.plaud + result.wrote["claude-code"];
// An arrival is owed to the import until the event was said: a look made while the server of the machine was closed
// keeps it, and the next look says it.
const owed = readJsonOr(file, {}).owed === true;
let asked = { en: "", fr: "" };
// FLOW_FOLLOW_QUIET=1: the notes are written and the import is not asked for (a first filling of the archive, read later).
if (process.env.FLOW_FOLLOW_QUIET === "1") {
  if (total > 0 || result.dropped) asked = { en: "; the import is not asked for (FLOW_FOLLOW_QUIET)", fr: " ; l'import n'est pas demandé (FLOW_FOLLOW_QUIET)" };
}
else if (total > 0 || result.dropped || owed) {
  const e = await emit("chart.memory-wiki.sources.arrived", { count: total }, { space: input.space ? spaceOf(input) : undefined });
  asked = e.ok ? { en: "; the import was asked for", fr: " ; l'import a été demandé" }
    : { en: `; the import was not asked for, it will be at the next look: ${e.error.en}`, fr: ` ; l'import n'a pas été demandé, il le sera à la prochaine visite : ${e.error.fr}` };
  if (e.ok !== !owed) await locked(home, async () => { const state = readJsonOr(file, undefined); if (state) { if (e.ok) delete state.owed; else state.owed = true; writeJson(file, state); } });
}
// The app says when the sources were last looked at, and how many wait to be read.
writeView(input, home);
const problems = FOLLOWED.filter(id => result.sources[id].on && result.sources[id].problem).map(id => ({ id, problem: result.sources[id].problem }));
writeJson(join(out, "followed.json"), { wrote: result.wrote, dropped: result.dropped, problems: problems.map(p => `${p.id}: ${p.problem.en}`), at: now() });
const on = FOLLOWED.filter(id => result.sources[id].on);
done(`${result.wrote.plaud} recordings of Plaud, ${result.wrote["claude-code"]} days of Claude Code sessions${result.dropped ? ", the inbox changed" : ""}${on.length ? "" : " (only the inbox is followed)"}${asked.en}${problems.map(p => `; ${p.id}: ${p.problem.en}`).join("")}`,
  `${result.wrote.plaud} enregistrements de Plaud, ${result.wrote["claude-code"]} jours de sessions Claude Code${result.dropped ? ", la boîte de dépôt a changé" : ""}${on.length ? "" : " (seule la boîte de dépôt est suivie)"}${asked.fr}${problems.map(p => ` ; ${p.id} : ${p.problem.fr}`).join("")}`);
