// Where the release record of an installed chart is (RFC 0020 §2), for the readers that only read a file (the checks):
// the machine scope's folder when it holds one, else the space's (`default` when none is named). A project instance's
// (RFC 0029 §2) is under its project; a chart a project chart requires is read in the project, then in its space. Read
// only.
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { HOME } from "../lib/paths.mjs";
import { DEFAULT_SPACE, projectState, scopeParts, spaceState } from "./paths.mjs";

const SPACE = /^[a-z][a-z0-9-]{1,31}$/;

/**
 * Where the answers of a chart being added are kept (alta-chart §14, "Before the agreement"): next to its release's place.
 * @param {string} chart
 * @param {{ home?: string, space?: string, project?: string }} [at]
 */
export function addingFile(chart, { home = HOME, space, project } = {}) {
  const machine = join(home, ".local/state/alta/charts", chart, "adding.json");
  if (existsSync(machine)) return machine;
  return join(dirname(releaseFile(chart, { home, space, project })), "adding.json");
}

/**
 * The release.json of `chart`: in the machine scope, else in `space` (a space id, or a project instance's scope word
 * `<space>@<project>`; `default` when none), in `project` of that space first when one is named.
 * @param {string} chart
 * @param {{ home?: string, space?: string, project?: string }} [opts]
 */
export function releaseFile(chart, { home = HOME, space, project } = {}) {
  const machine = join(home, ".local/state/alta/charts", chart, "release.json");
  if (existsSync(machine) || space === "machine") return machine;
  const parts = scopeParts(space);
  const sp = SPACE.test(String(parts.space ?? "")) ? parts.space : DEFAULT_SPACE;
  const pr = project ?? parts.project;
  const inSpace = join(spaceState(sp, home), "charts", chart, "release.json");
  if (pr && SPACE.test(String(pr))) {
    const own = join(projectState(sp, pr, home), "charts", chart, "release.json");
    return existsSync(own) || !existsSync(inSpace) ? own : inSpace;
  }
  return inSpace;
}
