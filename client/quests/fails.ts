// What stopped a step's run, in one sentence of the player's language: the narrator says it while the step waits
// (client/guide/guide.ts). A known reason has the game's own sentence; another line is said as the program wrote it
// in English, and as a plain sentence in another language. A run that still needs an answer is not a failure here.

import { failReasons, knownReason } from "../../core/runs/card";
import type { RunView } from "../../packages/ui-core/src/client";
import { S } from "../app/state";
import { T } from "../app/i18n";

/** A program's line in the player's words: a known reason's sentence, else null in English (the line itself), else a plain one. */
export function reasonSentence(text: string): string | null {
  const r = knownReason(text);
  if (r) return T(`run.why.${r.key}`, r.vars);
  return S.lang === "en" ? null : T("run.why.other");
}

/** The sentence for a run that failed (null when it did not fail, was stopped by the player, or only needs an answer). */
export function failSentenceOf(run: RunView | undefined): string | null {
  if (!run || run.state !== "failed") return null;
  const fails = failReasons(run as Parameters<typeof failReasons>[0]).reasons;
  if (fails.length) return reasonSentence(fails[0]) ?? T("run.stoppedAt", { why: fails[0] });
  if (run.result?.needs?.length) return null;
  return T("run.failed");
}
