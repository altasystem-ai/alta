// Generate the talking avatar for step.item from reads.text and the language profile, through HeyGen (secret HEYGEN_API_KEY).
// STUB: writes a placeholder. Replace with the real work; keep the contract of scripts/step.mjs.
import { step, write, done } from "./step.mjs";

write("avatar-video", "avatar.json", JSON.stringify({ todo: "Generate the talking avatar for step.item from reads.text and the language profile, through HeyGen (secret HEYGEN_API_KEY).", step: step.step, item: step.item ?? null, round: step.round, reads: step.reads }, null, 2));
done("avatar generated (stub)", "avatar généré (essai)");
