// Translate the lessons, quizzes and activities of the Rise export (reads.scorm) into step.item, keeping the imposed words.
// STUB: the real work reads the Rise export and translates every lesson. This one writes a course of one lesson that
// holds the approved text of the language, so the steps after it have a course to read. Replace it with the real
// work; keep the contract of scripts/step.mjs.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { step, write, done } from "./step.mjs";

const file = join(step.reads.text ?? "", "text.md");
const text = existsSync(file) ? readFileSync(file, "utf8") : "";
write("course-text", "course.md", `# Lesson 1 (${step.item ?? "course"})\n\n${text}`);
done("course translated (stub)", "cours traduit (essai)");
