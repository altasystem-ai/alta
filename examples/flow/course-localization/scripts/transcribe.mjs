// Transcribe the source video (reads.video) with timecodes, e.g. whisper.cpp on this machine.
// STUB: writes a placeholder. Replace with the real work; keep the contract of scripts/step.mjs.
import { step, write, done } from "./step.mjs";

write("transcript", "transcript.json", JSON.stringify({ todo: "Transcribe the source video (reads.video) with timecodes, e.g. whisper.cpp on this machine.", step: step.step, item: step.item ?? null, round: step.round, reads: step.reads }, null, 2));
done("transcribed (stub)", "transcrit (essai)");
