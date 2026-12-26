// Executor transcription.connect { provider: "local" }: the bound runtime transcribes voice notes on this machine,
// through its verb `bind { kind: "transcription", provider }` (alta-runtime §3, §4). The module local-transcription
// put the program and the model in place (modules/local-transcription/scripts/install.sh); this file only says where
// they are, so the adapter never reads Alta's files: the program found on the server's PATH (lib/bins.mjs), the
// engine's command that hears a video (`alta-hear`), the model's fixed path, and the speech locale of the owner's language (Talk mode on macOS, set only when unset). The
// card, the argv and the undo are the adapter's. Proof: the `transcription { local: true }` check.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { programPath } from "./terminal.mjs";
import { HOME } from "../lib/paths.mjs";
import { routed } from "../runtimes/route.mjs";

/** The model the module local-transcription downloads (its install.sh names the same file, tested equal). */
export const MODEL = "ggml-large-v3-turbo-q5_0.bin";
export const modelPath = (home = HOME) => join(home, ".local", "share", "alta", "models", "whisper", MODEL);

/** The engine's command that says the words of a video (engine/scripts/run/alta-hear), linked there by its install. */
export const hearPath = (home = HOME) => join(home, ".local", "bin", "alta-hear");

/** The owner's language (the engine's answers, ~/.config/alta/onboarding.json) as a speech locale, or none. */
export const SPEECH_LOCALES = {
  english: "en-US", french: "fr-FR", francais: "fr-FR", "français": "fr-FR", spanish: "es-ES", german: "de-DE",
  italian: "it-IT", portuguese: "pt-PT", dutch: "nl-NL", thai: "th-TH", japanese: "ja-JP", chinese: "zh-CN",
};
export function speechLocale(home = HOME) {
  try {
    const lang = JSON.parse(readFileSync(join(home, ".config", "alta", "onboarding.json"), "utf8"))?.language;
    return typeof lang === "string" ? SPEECH_LOCALES[lang.trim().toLowerCase()] : undefined;
  } catch { return undefined; }
}

/** The step's arguments with what the server knows of this machine (the adapter's `local` provider reads them). */
export function resolved(a) {
  if (a?.provider !== "local") return a;
  const program = programPath("whisper-cli");
  const locale = speechLocale();
  return { ...a, model: modelPath(), hear: hearPath(), ...(program ? { program } : {}), ...(locale ? { locale } : {}) };
}

const r = routed("transcription.connect", "bind", a => ({ kind: "transcription", provider: a.provider }));
export default {
  ...r,
  validate: a => (a?.provider === "local" ? r.validate(resolved(a)) : r.validate(a)),
  probe: (a, env) => r.probe(resolved(a), env),
  plan: (a, probe, env) => r.plan(resolved(a), probe, env),
  run: (a, ctx) => r.run(resolved(a), ctx),
  verify: a => r.verify(resolved(a)),
  undo: (a, ctx) => r.undo(resolved(a), ctx),
};
