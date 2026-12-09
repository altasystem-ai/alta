// Fetch the film excerpts in the language step.item at the timecodes of the script, through the film service (secret FILMS_API_KEY).
// STUB: writes a placeholder. Replace with the real work; keep the contract of scripts/step.mjs.
import { step, write, done } from "./step.mjs";

write("clips", "clips.json", JSON.stringify({ todo: "Fetch the film excerpts in the language step.item at the timecodes of the script, through the film service (secret FILMS_API_KEY).", step: step.step, item: step.item ?? null, round: step.round, reads: step.reads }, null, 2));
done("excerpts fetched (stub)");
