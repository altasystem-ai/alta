// A chart of the repository as the engine works with it (core/charts/short.ts), from its chart.json.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { readChart } from "../../packages/sdk/src/node";

export const chartAt = (file: string | URL): any => readChart(dirname(file instanceof URL ? fileURLToPath(file) : file));
/** The chart.json of a folder as its author wrote it, for a test that writes a changed one. */
export const writtenAt = (dir: string): any => JSON.parse(readFileSync(join(dir, "chart.json"), "utf8"));
/** A JSON file; a chart.json as the engine works with it. */
export const readJson = (file: string | URL): any => (/(^|\/)chart\.json$/.test(String(file)) ? chartAt(file) : JSON.parse(readFileSync(file, "utf8")));
/** A chart in the engine's shape whose sign-ins, services and steps are written by hand. */
export const pinnedBrief = (): any => JSON.parse(readFileSync(new URL("../fixtures/pinned-brief.json", import.meta.url), "utf8"));
