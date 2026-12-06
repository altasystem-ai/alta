// Personal quests generated from the owner's tasks (PLAN-V2 P7, P8; lot Q2). Two sources:
//   - tasks typed in the game (Save.tasks): one quest each, made by a declaration (a manual step);
//   - a Markdown file of checkboxes under ~/ that the owner chose, read by the server and never written by the game:
//     one quest each, proven by the source itself (check `task`: the box is ticked in the file).
// 5 xp a task, at most 25 a day (the core's record() caps it); no streak. A task that leaves its source takes its
// quest with it (the xp already won stays: see evaluate()).
// A task already ticked in the file the first time the game sees it gives nothing: its quest is only made once the
// game saw the task open (Save.seen["task:<id>"], written by the client) or once it was rewarded.

import type { Branch, QuestDef, Save } from "../standard";
import { XP } from "../standard";
import { generatedBranch, same, type Say } from "./common";

export const PERSONAL_BRANCH = "_personal";
/** A task of the file, as GET /api/tasks and /api/game (sources.tasks) give it. */
export interface FileTask { id: string; title: string; done: boolean }
export interface TaskSource { source: string | null; tasks: FileTask[] }

export const TASK_ID = /^[a-z0-9][a-z0-9-]{0,39}$/;
export const personalUid = (taskId: string) => `${PERSONAL_BRANCH}.${taskId}`;
export const seenKey = (taskId: string) => `task:${taskId}`;
/** The step a typed task is declared done with (its tick key: "_personal.<id>/done"). */
export const DONE_STEP = "done";

function quest(id: string, title: string, say: Say, fromFile: boolean): QuestDef {
  return {
    id, uid: personalUid(id), act: 1, giver: "daemon", type: "personal",
    title: same(title), summary: say(fromFile ? "gen.personal.fromFile" : "gen.personal.fromGame"),
    reward: { xp: XP.personal },
    origin: { kind: "task", ref: id },
    steps: [fromFile
      ? { id: DONE_STEP, kind: "check", title: say("gen.personal.fileStep"), hint: say("gen.personal.fileHint"), check: { type: "task", id } }
      : { id: DONE_STEP, kind: "manual", human: "judge", title: say("gen.personal.gameStep") }],
  };
}

/** The personal branch: the tasks typed in the game, then the open (or seen open) tasks of the owner's file. */
export function personalBranch(file: TaskSource | null | undefined, save: Save, say: Say): Branch | null {
  const quests: QuestDef[] = [];
  const ids = new Set<string>();
  for (const t of save.tasks ?? []) {
    if (!TASK_ID.test(t.id) || ids.has(t.id) || !t.title?.trim()) continue;
    ids.add(t.id);
    quests.push(quest(t.id, t.title.trim(), say, false));
  }
  for (const t of file?.tasks ?? []) {
    if (!t || !TASK_ID.test(t.id) || ids.has(t.id) || !t.title?.trim()) continue;
    if (t.done && !save.seen?.[seenKey(t.id)] && !save.log?.[personalUid(t.id)]) continue;
    ids.add(t.id);
    quests.push(quest(t.id, t.title.trim(), say, true));
  }
  return generatedBranch(PERSONAL_BRANCH, say("gen.personal.branch"), say("gen.personal.act"), quests);
}
