// Put the edited video back into the course: one SCORM package for step.item, ready to test in the LMS.
// STUB: writes a placeholder. Replace with the real work; keep the contract of scripts/step.mjs.
import { step, write, done } from "./step.mjs";

write("delivery", "package.json", JSON.stringify({ todo: "Put the edited video back into the course: one SCORM package for step.item, ready to test in the LMS.", step: step.step, item: step.item ?? null, round: step.round, reads: step.reads }, null, 2));
done("package ready (stub)", "paquet prêt (essai)");
