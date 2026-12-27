// Generate the talking avatar for step.item from reads.text and the language profile, through HeyGen (secret HEYGEN_API_KEY).
// STUB: writes a placeholder. Replace with the real work; keep the contract of scripts/step.mjs.
//
// What a script reads: a step's output is a folder (reads.text: the folder pick wrote, with text.md in it); a file
// given at start is the file's own path (reads.profiles: …/inputs/profiles/profiles.json), absent when not given.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { step, write, done } from "./step.mjs";

const text = readFileSync(join(step.reads.text, "text.md"), "utf8");
// the profile: from the profiles file given at start, else from the text the profile step asked a person for
const profiles = step.reads.profiles ? JSON.parse(readFileSync(step.reads.profiles, "utf8")) : {};
const asked = step.reads.profile && existsSync(join(step.reads.profile, "text.md")) ? readFileSync(join(step.reads.profile, "text.md"), "utf8") : null;
const profile = profiles[step.item] ?? { notes: asked };

write("avatar-video", "avatar.json", JSON.stringify({ todo: "Generate the talking avatar through HeyGen (secret HEYGEN_API_KEY).", item: step.item ?? null, round: step.round, avatar: profile.avatar ?? null, voice: profile.voice ?? null, words: text.split(/\s+/).filter(Boolean).length }, null, 2));
done(`avatar ${profile.avatar ?? "from the asked profile"}, voice ${profile.voice ?? "-"} (stub)`, `avatar ${profile.avatar ?? "du profil demandé"}, voix ${profile.voice ?? "-"} (essai)`);
