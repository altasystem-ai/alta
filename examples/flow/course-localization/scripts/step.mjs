// Shared by the scripts of this flow: reads the step's JSON (alta.flow-step/0.1) on standard input, and helps write
// the result. A script's last line of output is JSON: {"note": "..."} (or {"verdict": "yes" | "no", "comment": "..."}
// for a step with a verdict). Exit with a code other than 0 to fail; the step's retry decides what follows.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const step = JSON.parse(readFileSync(0, "utf8"));
/** Writes `name` (a file) into the folder of the output `output`. */
export const write = (output, name, content) => writeFileSync(join(step.writes[output], name), content);
export const done = note => console.log(JSON.stringify({ note }));
/** The step's secret (named by its service in flow.json), from its environment. */
export const secret = name => process.env[name] ?? (console.error(`${name} is not set`), process.exit(1));
