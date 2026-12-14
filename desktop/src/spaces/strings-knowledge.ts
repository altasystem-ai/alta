// The words of the tab Knowledge of a space and a document open (KnowledgeTab.tsx, KnowledgeDocument.tsx) (English and French, same keys, nobody addressed: see words.ts). Owned by that part.
import { wordsOf } from "./words";

const EN = {
  "title": "Knowledge",
  "placeholder": "What the space knows comes here: its profile and its documents.",
};

const FR: Record<keyof typeof EN, string> = {
  "title": "Savoir",
  "placeholder": "Ce que sait l'espace vient ici : son profil et ses documents.",
};

export type Key = keyof typeof EN;
export const t = wordsOf<Key>(EN, FR);
