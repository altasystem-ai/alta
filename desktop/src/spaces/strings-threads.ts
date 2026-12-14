// The words of the tab Threads of a space and a thread open (ThreadsTab.tsx) (English and French, same keys, nobody addressed: see words.ts). Owned by that part.
import { wordsOf } from "./words";

const EN = {
  "title": "Threads",
  "placeholder": "The threads between the agents of the space come here.",
};

const FR: Record<keyof typeof EN, string> = {
  "title": "Échanges",
  "placeholder": "Les échanges entre les agents de l'espace viennent ici.",
};

export type Key = keyof typeof EN;
export const t = wordsOf<Key>(EN, FR);
