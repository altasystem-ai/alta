// A chart of the repository as the engine works with it (core/charts/short.ts), from its chart.json.
import { readFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { readChart } from "../../packages/sdk/src/node";

export const chartAt = (file: string | URL): any => readChart(dirname(file instanceof URL ? fileURLToPath(file) : file));
/** A JSON file; a chart.json as the engine works with it. */
export const readJson = (file: string | URL): any => (/(^|\/)chart\.json$/.test(String(file)) ? chartAt(file) : JSON.parse(readFileSync(file, "utf8")));
