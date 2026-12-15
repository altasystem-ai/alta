// Executor voice.say { line }: the Daemon says one line of a closed list with the voice made on this Mac, and the page
// plays it. No capability, no plan card (`card: "none"`): it writes nothing the player keeps, one click. macOS only,
// never hosted.
//
// The argv: `local-voice say <the line's words> <file.wav> --lang <en|fr>` (modules/local-voice/local-voice), the words
// taken from the table below only, in the player's language. The file is written in this server's own temporary
// folder (server/lib/audio.mjs); the page fetches it once (GET /api/capture/said/<id>), then it is deleted (5 minutes
// at most). The proof of the step is `seen { key: "played:<step>" }`, marked by the page once it has played it.

import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { childEnv } from "../lib/bins.mjs";
import { saidFile } from "../lib/audio.mjs";
import { readSave } from "../save.mjs";
import { programPath } from "./terminal.mjs";
import { voiceDir } from "./voice-make.mjs";

/** line → its words. The keys are the `line` values of the executor table. */
export const LINES = {
  hello: { en: "Hello. This is my voice now.", fr: "Bonjour. C'est ma voix, maintenant." },
};

export default {
  id: "voice.say",
  validate(a) {
    const keys = Object.keys(a ?? {});
    if (keys.length !== 1 || keys[0] !== "line") return ["line is the only argument"];
    return Object.hasOwn(LINES, a.line) ? [] : [`line must be one of ${Object.keys(LINES).join(", ")}`];
  },
  probe() { return { tool: !!programPath("local-voice"), voice: existsSync(join(voiceDir(), "voice.json")) }; },
  plan(a, probe) {
    return {
      summary: "Say one line with the main agent's voice",
      title: { en: "Listen to the voice", fr: "Écouter la voix" },
      body: { en: "The main agent says one line with the voice made on this Mac; it plays here.", fr: "L'agent principal dit une phrase avec la voix faite sur ce Mac ; elle se joue ici." },
      command: "local-voice say <line> <file.wav>",
      writes: [],
      ...(probe && !probe.tool ? { blocked: { en: "The voice workflow is not installed on this Mac yet.", fr: "Le module de voix n'est pas encore installé sur ce Mac." } }
        : probe && !probe.voice ? { blocked: { en: "There is no voice yet: one has to be made first.", fr: "Il n'y a pas encore de voix : il faut d'abord en faire une." } } : {}),
    };
  },
  async run(a, { signal, log }) {
    const lv = programPath("local-voice");
    if (!lv) return { ok: false, error: "the voice workflow is not installed" };
    if (!existsSync(join(voiceDir(), "voice.json"))) return { ok: false, error: "there is no voice yet" };
    const lang = /** @type {{ lang?: string }} */ (await readSave().catch(() => ({}))).lang === "fr" ? "fr" : "en";
    const words = LINES[a.line][lang];
    const out = saidFile();
    const ok = await new Promise(resolve => execFile(lv, ["say", words, out.file, "--lang", lang], { timeout: 5 * 60 * 1000, signal, env: childEnv({ NO_COLOR: "1" }) }, e => resolve(!e)));
    if (signal?.aborted) return { ok: false, error: "cancelled" };
    if (!ok || !existsSync(out.file)) { log("the voice could not say the line"); return { ok: false, error: "the voice could not say the line" }; }
    log("the line is ready to play", { line: a.line });
    return { ok: true, line: a.line, play: `/api/capture/said/${out.id}`, said: LINES[a.line] };
  },
};
