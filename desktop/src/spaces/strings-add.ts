// The words of adding a chart to a space (AddChart.tsx) (English and French, same keys, nobody addressed: see words.ts). Owned by that part.
import { wordsOf } from "./words";

const EN = {
  "title": "Add a chart",
  "placeholder": "Adding a chart to this space comes here.",
};

const FR: Record<keyof typeof EN, string> = {
  "title": "Ajouter un chart",
  "placeholder": "L'ajout d'un chart à cet espace vient ici.",
};

export type Key = keyof typeof EN;
export const t = wordsOf<Key>(EN, FR);
