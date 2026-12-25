// The words of a repair that stopped (StoppedRepairs.tsx, on every page of System), in English and French with the same
// keys, nobody addressed (spaces/words.ts).
import { wordsOf } from "../spaces/words";

const EN = {
  "title": "An automatic repair stopped",
  "again": "Repair again",
  "againLabel": "Repair again: {title}",
  "asked": "Asked. The next check, within five minutes, repairs it.",
  "refused": "The repair could not be asked.",
};
const FR: typeof EN = {
  "title": "Une réparation automatique s'est arrêtée",
  "again": "Relancer la réparation",
  "againLabel": "Relancer la réparation : {title}",
  "asked": "Demandé. Le prochain contrôle, dans les cinq minutes, lance la réparation.",
  "refused": "La réparation n'a pas pu être demandée.",
};
export const stoppedWords = wordsOf(EN, FR);
