// Where the release record of an installed chart is (RFC 0020 §2), for the readers that only read a file (the checks):
// the machine scope's folder when it holds one, else the space's (`default` when none is named). Read only.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { HOME } from "../lib/paths.mjs";
import { DEFAULT_SPACE, spaceState } from "./paths.mjs";

const SPACE = /^[a-z][a-z0-9-]{1,31}$/;

/** The release.json of `chart`: in the machine scope, else in `space` (a space id; `default` when none). */
export function releaseFile(chart, { home = HOME, space } = {}) {
  const machine = join(home, ".local/state/alta/charts", chart, "release.json");
  if (existsSync(machine) || space === "machine") return machine;
  return join(spaceState(SPACE.test(String(space ?? "")) ? space : DEFAULT_SPACE, home), "charts", chart, "release.json");
}
