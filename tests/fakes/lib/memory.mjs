// What the parts `memory` and `upkeep` leave in a test's home, for the fake `alta-step` and for a test that writes the
// markers of an installed machine by hand: the fake gbrain's config, the models of the fake Ollama, and that Ollama in
// ~/.local/bin (it is not in tests/fakes/bin: the tests of pkg.install need it absent). Read by the check `memory`.
import { existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OLLAMA = join(dirname(dirname(fileURLToPath(import.meta.url))), "ollama", "ollama");
const MODELS = { ollama: "ollama:qwen3-embedding:0.6b", openai: "openai:text-embedding-3-large", voyage: "voyage:voyage-4" };
const read = (f, d) => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return d; } };

/** @param {string} home @param {{ embeddings?: "ollama" | "openai" | "voyage", upkeep?: boolean }} [o] */
export function memoryThere(home, o = {}) {
  const f = join(home, ".gbrain", "config.json"), was = read(f, {});
  const model = o.embeddings ? MODELS[o.embeddings] : was.embedding_model ?? MODELS.ollama;
  const local = model.startsWith("ollama:"), chat = o.upkeep && local ? "ollama:qwen3:8b" : was.chat_model;
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, JSON.stringify({ ...was, engine: "postgres", embedding_model: model, ...(chat ? { chat_model: chat } : {}) }) + "\n", { mode: 0o600 });
  if (!local) return;
  const m = join(home, ".fake-ollama.json");
  writeFileSync(m, JSON.stringify([...new Set([...read(m, []), ...[model, chat].filter(Boolean).map(x => x.slice("ollama:".length))])]));
  const p = join(home, ".local", "bin", "ollama");
  if (existsSync(p)) return;
  mkdirSync(dirname(p), { recursive: true });
  symlinkSync(OLLAMA, p);   // a link: the sandbox runs a program of tests/fakes only
}
