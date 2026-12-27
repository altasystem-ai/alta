// List, with their timecodes, the speaker's gestures and every motion design effect of reads.video (frames cut with
// ffmpeg, read by a model that sees images), as motion.json: [{ "at": "00:01:02.5", "kind": "...", "text": "..." }].
// STUB: writes a placeholder. Replace with the real work; keep the contract of scripts/step.mjs.
import { step, write, done } from "./step.mjs";

write("motion", "motion.json", JSON.stringify([{ at: "00:00:00.0", kind: "todo", text: "Read the gestures and the motion design of the source video.", video: step.reads.video }], null, 2));
done("gestures and effects listed (stub)", "gestes et effets relevés (essai)");
