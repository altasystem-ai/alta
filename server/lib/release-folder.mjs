// Where an installed chart's files are read: the copy its release keeps (`kept`, written at install under
// ~/.local/share/alta/charts/.versions/<chart>/<version>), else the folder it was installed from (`folder`) while that
// still holds them. The folder is the catalog's, and goes away with the app or the checkout it came from: a chart
// read only from there could not be shown, removed or forgotten any more. Every reader of a release's chart goes
// through here (tests/release-folder.test.ts keeps it so).
import { existsSync } from "node:fs";
import { join } from "node:path";
import { readChart } from "./chart-file.mjs";

/** The folder that holds the release's chart.json: its kept copy, else its folder; null when neither does. */
export function releaseFolder(r) {
  return [r?.kept, r?.folder].find(f => typeof f === "string" && existsSync(join(f, "chart.json"))) ?? null;
}

/** The release's chart, read from `releaseFolder`, or null. */
export function releaseChart(r) {
  const f = releaseFolder(r);
  return f ? readChart(f) : null;
}
