// The words of the decisions (DecisionsTab.tsx: one space; DecisionsPage.tsx: every space) (English and French, same keys, nobody addressed: see words.ts). Owned by that part.
import { wordsOf } from "./words";

const EN = {
  "title": "Decisions",
  "placeholder": "What waits for a decision comes here.",
};

const FR: Record<keyof typeof EN, string> = {
  "title": "Décisions",
  "placeholder": "Ce qui attend une décision vient ici.",
};

export type Key = keyof typeof EN;
export const t = wordsOf<Key>(EN, FR);
