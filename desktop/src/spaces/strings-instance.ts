// The words of the page of one instance (InstancePage.tsx) (English and French, same keys, nobody addressed: see words.ts). Owned by that part.
import { wordsOf } from "./words";

const EN = {
  "title": "Agent",
  "placeholder": "The page of this agent comes here: its agents, values, work, documents and threads.",
};

const FR: Record<keyof typeof EN, string> = {
  "title": "Agent",
  "placeholder": "La page de cet agent vient ici : ses agents, ses réglages, son travail, ses documents et ses échanges.",
};

export type Key = keyof typeof EN;
export const t = wordsOf<Key>(EN, FR);
