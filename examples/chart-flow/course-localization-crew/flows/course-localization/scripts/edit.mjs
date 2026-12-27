// Edit the video: same intro, the avatar, the motion effects of reads.motion, the excerpts, the outro (e.g. ffmpeg).
// STUB: writes a placeholder. Replace with the real work; keep the contract of scripts/step.mjs.
import { step, write, done } from "./step.mjs";

write("video-out", "video.json", JSON.stringify({ todo: "Edit the video: same intro, the avatar, the motion effects of reads.motion, the excerpts, the outro (e.g. ffmpeg).", step: step.step, item: step.item ?? null, round: step.round, reads: step.reads }, null, 2));
done("video edited (stub)", "vidéo montée (essai)");
