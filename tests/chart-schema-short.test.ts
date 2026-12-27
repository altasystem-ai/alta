// The JSON Schema of alta.chart/0.2 agrees with the validator: every chart of this repository that passes `alta lint` passes it.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { shortOf } from "../core/charts/short";
import { schemaFor, validateSchema } from "../packages/sdk/src/index";
import { readChart } from "../packages/sdk/src/node";

const ROOT = join(import.meta.dirname, "..");
describe("the JSON Schema of a chart", () => {
  const files = execFileSync("git", ["ls-files", "-co", "--exclude-standard", "*chart.json"], { cwd: ROOT, encoding: "utf8" }).split("\n")
    .filter(f => /(^|\/)chart\.json$/.test(f) && !/_refused|invalid/.test(f)).filter(f => shortOf(readChart(join(ROOT, dirname(f))))?.problems.length === 0);
  it.each(files)("%s", f => expect(validateSchema(schemaFor("alta.chart/0.2")!, JSON.parse(readFileSync(join(ROOT, f), "utf8")))).toEqual([]));
  it("refuses a field that does not exist", () => expect(validateSchema(schemaFor("alta.chart/0.2")!, { schema: "alta.chart/0.2", name: "x-y", version: "1.0.0", description: "x", partz: 1 })).not.toEqual([]));
});
