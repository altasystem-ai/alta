// The scope of an instance, as the guard and the document read it (RFC 0029 §3): a project instance is the scope word
// `<space>@<project>` inside the server, and its checks carry its space and project; any other instance keeps its
// space or the machine scope, and its checks the runtime names of its space (RFC 0020 §5).
import { core } from "../lib/core.mjs";
import { isProjectScope, scopeOfRecord, scopeParts } from "../spaces/paths.mjs";

const S = await core("system/document.ts");
const SP = await core("spaces/spaces.ts");
const P = await core("charts/plan.ts");

/** The scope word of an installed instance: `<space>@<project>` for a project instance, else `releaseScope`. */
export const instanceScope = (chart, record) => (typeof record?.project === "string" ? scopeOfRecord(record) : S.releaseScope(chart, record));

/** A check of an instance, in its scope: a project instance's names its space and project. */
export function instanceCheck(scope, check) {
  if (!isProjectScope(scope)) return SP.runtimeCheck(scope, check);
  const { space, project } = scopeParts(scope);
  return P.projectCheck(space, project, check);
}

/** What a journal row or a check's environment says of a scope: `{ space, project }`, `{ space }` outside default, or {}. */
export function scopeWhere(scope) {
  if (isProjectScope(scope)) return scopeParts(scope);
  return scope && scope !== SP.MACHINE_SCOPE && scope !== SP.DEFAULT_SPACE ? { space: scope } : {};
}
