// What a value's `ideas` propose, read on this machine when its field is shown (alta-chart §4): the folders of the
// tablet the chart writes to, the agents of this machine. Read only, asked by the owner's page, never logged nor kept.
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { HOME } from "../lib/paths.mjs";
import { core } from "../lib/core.mjs";
import { hostAgents } from "../lib/charts.mjs";
import { ask } from "../lib/signin-live.mjs";
import { signinProgram } from "../lib/signin-program.mjs";
import { runCheck } from "../checks/index.mjs";

const { MAIN_TITLE } = await core("spaces/spaces.ts");
const S = await core("runs/signin.ts"), V = await core("charts/values.ts");
/** How many names a page shows. */
const MAX = 12;

/** The folders of each tablet, `/A/B`: the reMarkable's from its cloud, the iPad's from iCloud Drive. */
const FOLDERS = {
  async remarkable() {
    // Without a pairing the program asks for a code: it is not run.
    if ((await runCheck({ type: "signin", tool: "rmapi" }, { home: HOME, map: null, bridges: null })).status !== "pass") return [];
    const path = signinProgram(S.signinTool("rmapi"));
    if (!path) return [];
    const r = await ask(path, ["find", "/"], 25_000);
    return r.out.split("\n").flatMap(l => { const m = /^\[d\]\s+(\/?.+?)\/?\s*$/.exec(l); return m ? [m[1].startsWith("/") ? m[1] : `/${m[1]}`] : []; });
  },
  async ipad() {
    const drive = join(HOME, "Library/Mobile Documents/com~apple~CloudDocs");
    if (!existsSync(drive)) return [];
    return readdirSync(drive, { withFileTypes: true }).filter(e => e.isDirectory() && !e.name.startsWith(".")).map(e => `/${e.name}`);
  },
};

/** The agents of this machine, `main` first: their names in the runtime, and their titles. */
export function agentIdeas() {
  const all = [{ name: "main", title: MAIN_TITLE }, ...hostAgents()].slice(0, MAX);
  return { ideas: all.map(a => a.name), titles: Object.fromEntries(all.flatMap(a => (a.title?.en && a.title?.fr ? [[a.name, { en: a.title.en, fr: a.title.fr }]] : []))) };
}

/** The names proposed for a value with the answers given so far: those its own rules accept, the shortest paths first. */
export async function valueIdeas(values, id, answers = {}) {
  const v = Object.hasOwn(values ?? {}, id) ? values[id] : undefined;
  const from = v?.ideas?.folders;
  if (!from) return [];
  const on = V.refOf(from), device = on ? answers[on] ?? values[on]?.default : from;
  if (!Object.hasOwn(FOLDERS, device)) return [];
  const depth = x => x.split("/").length;
  let found = [];
  try { found = await FOLDERS[device](); } catch { /* nothing to propose: the field is typed */ }
  return [...new Set(found)].filter(x => x !== "/" && !/^\/trash(\/|$)/i.test(x) && !V.answerProblems(values, id, x).length)
    .sort((a, b) => depth(a) - depth(b) || a.localeCompare(b)).slice(0, MAX);
}
