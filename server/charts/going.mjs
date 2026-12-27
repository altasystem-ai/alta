// The installs agreed to and not over, as the setup screen keeps them in the save (`answers.going.<chart>`,
// docs/standards/alta-onboarding-0.3.md, "Screens"): `<when> <charts>` while the app waits for it, `<when> behind
// <charts>` once only the lines in the background are left, empty when it ended.
//
//   goingOf(save)              [{ key, behind, charts }]
//   setupGoing(save, system)   whether the install of the machine's system chart is one the app still waits for
//   behindOf(save)             whether an install goes on in the background: the app shows it and carries on with it
//   tellShell(ipc), said(save) the Mac app is told when the setup starts and ends, to say so before it quits

import { readFileSync } from "node:fs";
import { SAVE } from "../lib/paths.mjs";
import { cleanSave } from "../save.mjs";

const PREFIX = "answers.going.", CHART = /^[a-z][a-z0-9-]{0,63}$/;

/** @param {any} save */
export function goingOf(save) {
  const out = [];
  for (const [key, v] of Object.entries(save?.answers ?? {})) {
    if (!key.startsWith(PREFIX) || !v) continue;
    const [at, ...words] = String(v).split(" "), behind = words[0] === "behind";
    const charts = (behind ? words.slice(1) : words).filter(x => CHART.test(x));
    if (!Number.isNaN(Date.parse(at)) && charts.length) out.push({ key, behind, charts });
  }
  return out;
}
/** @param {any} save @param {string} [system] the system chart's id */
export const setupGoing = (save, system = "alta-os") => goingOf(save).some(g => !g.behind && g.charts.includes(system));

/** @param {any} save */
export const behindOf = save => goingOf(save).some(g => g.behind);

/** The save read at once (the machine's document is built from it). */
export function saveNow() { try { return cleanSave(JSON.parse(readFileSync(SAVE, "utf8"))); } catch { return {}; } }

/** @type {((m: any) => void) | null} */
let shell = null;
let last = false;
export function said(save) {
  const on = setupGoing(save);
  if (shell && on !== last) shell({ type: "setup-going", on });
  last = on;
}
export function tellShell(ipc) { shell = ipc; last = false; said(saveNow()); }
