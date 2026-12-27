// The manifest of the adapter hermes, for the files that need a word of it (../runtime.json).
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const manifest = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "runtime.json"), "utf8"));
/** The version of this adapter. */
export const ADAPTER = String(manifest.adapter ?? "0.0.0");
