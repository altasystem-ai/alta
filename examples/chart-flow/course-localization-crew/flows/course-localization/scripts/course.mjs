// Translate the lessons, quizzes and activities of the Rise export (reads.scorm) into step.item, keeping the imposed words.
// STUB: writes a placeholder. Replace with the real work; keep the contract of scripts/step.mjs.
import { step, write, done } from "./step.mjs";

write("course-text", "course.json", JSON.stringify({ todo: "Translate the lessons, quizzes and activities of the Rise export (reads.scorm) into step.item, keeping the imposed words.", step: step.step, item: step.item ?? null, round: step.round, reads: step.reads }, null, 2));
done("course translated (stub)");
