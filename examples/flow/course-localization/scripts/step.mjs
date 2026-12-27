// Shared by the scripts of this flow: reads the step's JSON (alta.flow-step/0.1) on standard input, and helps write
// the result. A script's last line of output is JSON: {"note": {"en": "...", "fr": "..."}} (or {"verdict": "yes" | "no", "comment": "..."}
// for a step with a verdict). Exit with a code other than 0 to fail; the step's retry decides what follows.
//
// To try the chaining without the real work: FLOW_STUB_FAIL=<step>[:<times>] makes that step fail its first <times>
// tries (default 1), so its retry shows; FLOW_STUB_FAIL=<step>:always fails it every time, so the run fails there.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const step = JSON.parse(readFileSync(0, "utf8"));
/** Writes `name` (a file) into the folder of the output `output`. */
export const write = (output, name, content) => writeFileSync(join(step.writes[output], name), content);
/** Ends the step with a short note shown to people, in English and in French. */
export const done = (en, fr) => console.log(JSON.stringify({ note: { en, fr } }));
/** Ends the step with a failure: why, in English and in French. */
export const fail = (en, fr) => { console.log(JSON.stringify({ error: { en, fr } })); process.exit(1); };
/** The step's secret (named by its service in flow.json), from its environment. */
export const secret = name => process.env[name] ?? fail(`${name} is not set`, `${name} n'est pas défini`);

const [stubStep, stubTimes = "1"] = (process.env.FLOW_STUB_FAIL ?? "").split(":");
if (stubStep && stubStep === step.step) {
  const mark = join(step.dir, `.stub-fail-${step.step}${step.item ? "@" + step.item : ""}`);
  const tries = existsSync(mark) ? Number(readFileSync(mark, "utf8")) : 0;
  if (stubTimes === "always" || tries < Number(stubTimes)) {
    writeFileSync(mark, String(tries + 1));
    console.error(`stub: ${step.step} fails on purpose (try ${tries + 1}, FLOW_STUB_FAIL=${process.env.FLOW_STUB_FAIL})`);
    process.exit(1);
  }
}
