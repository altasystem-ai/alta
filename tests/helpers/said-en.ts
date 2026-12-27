// What a script of a module says on its last line, in the tests: both languages are given, and the English is compared.
import { expect } from "vitest";

/** The English of a said value (a note, an error, a problem), once both languages are seen to be there. */
export function saidEnOf(said: unknown): string {
  expect(said).toEqual({ en: expect.stringMatching(/\S/), fr: expect.stringMatching(/\S/) });
  return (said as { en: string }).en;
}

/** The note of a script that ended well, in English; empty when its last line is its failure. */
export function noteOf(last: string): string {
  let j: { note?: unknown } | undefined;
  try { j = JSON.parse(last); } catch { return ""; }
  return j?.note === undefined ? "" : saidEnOf(j.note);
}

/** Why a script failed, in English. */
export const errorOf = (last: string): string => saidEnOf(JSON.parse(last).error);
