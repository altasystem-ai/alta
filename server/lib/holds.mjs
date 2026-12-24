// What an install line may name that this machine has already (core/platform HOLDS, `Host.holds`): commands on the
// server's PATH and models Ollama keeps. Read only, names from the closed list only: files are looked at, nothing runs.

import { existsSync } from "node:fs";
import { join } from "node:path";
import { BIN_PATH } from "./bins.mjs";
import { core } from "./core.mjs";
import { HOME } from "./paths.mjs";

const { HOLDS } = await core("platform/platform.ts");
const models = process.env.OLLAMA_MODELS || join(HOME, ".ollama", "models");
const TTL_MS = 10_000;
let kept = { at: 0, list: /** @type {string[]} */ ([]) };

const there = name => {
  const [model, tag] = name.split(":");
  return tag ? existsSync(join(models, "manifests", "registry.ollama.ai", "library", model, tag)) : BIN_PATH.some(d => existsSync(join(d, name)));
};
/** @returns {string[]} */
export function holdsOf() {
  if (Date.now() - kept.at > TTL_MS) kept = { at: Date.now(), list: HOLDS.filter(there) };
  return kept.list;
}
