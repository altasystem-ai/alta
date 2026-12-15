// The uid of an instance's generated plan sections (alta-onboarding-0.3, "A chart's install"; RFC 0020 §3): the name a
// client asks for and renders an installed chart's install, remove or rollback under. Pure.

/**
 * The uid of a chart's generated section (`install`, `remove`, `rollback`) in a branch: `<branch>.<chart>.<what>` for an
 * instance of the machine scope or of the space `default` (their objects keep bare names, RFC 0020 §5), and
 * `<branch>.<space>.<chart>.<what>` for an instance of any other space. A space id and a chart id hold no dot, so the
 * number of segments tells the two apart.
 */
export function planUid(chart: string, space?: string, what: "install" | "remove" | "rollback" = "install", branch = "core", project?: string): string {
  // A project instance (RFC 0029 §3): `<branch>.<space>.<chart>@<project>.<what>`, its space named even when `default`.
  if (project) return `${branch}.${space && space !== "machine" ? space : "default"}.${chart}@${project}.${what}`;
  return space && space !== "default" && space !== "machine" ? `${branch}.${space}.${chart}.${what}` : `${branch}.${chart}.${what}`;
}

const INSTANCE_UID = /^([a-z0-9_][a-z0-9_-]*)\.(?:([a-z][a-z0-9-]{1,31})\.)?([a-z0-9][a-z0-9-]{0,63})(?:@([a-z][a-z0-9-]{1,31}))?\.(install|remove|rollback)$/;
/**
 * The instance a generated uid names, with its branch and what it does: `{ branch, chart, space?, project?, what }`,
 * or undefined. `space` is absent for the machine scope and `default` (planUid), except for a project instance.
 */
export function planUidOf(uid: unknown): { branch: string; chart: string; space?: string; project?: string; what: "install" | "remove" | "rollback" } | undefined {
  const m = typeof uid === "string" ? INSTANCE_UID.exec(uid) : null;
  if (!m || m[2] === "machine") return undefined;
  if (m[4] !== undefined) return m[2] ? { branch: m[1], chart: m[3], space: m[2], project: m[4], what: m[5] as "install" | "remove" | "rollback" } : undefined;
  if (m[2] === "default") return undefined;
  return { branch: m[1], chart: m[3], ...(m[2] ? { space: m[2] } : {}), what: m[5] as "install" | "remove" | "rollback" };
}

/**
 * The instance whose generated install a uid names (`core.<chart>.install`, `core.<space>.<chart>.install`: the
 * branch the server renders installs in), as `<chart>` or `<space>/<chart>`, or undefined. A client may ask for it for
 * any chart of the server's catalog, installed or not (`install=<chart>` or `<space>/<chart>`), and the server renders
 * it, its consent first (alta-onboarding-0.3, "A chart's install").
 */
export function installUidChart(uid: unknown): string | undefined {
  const q = planUidOf(uid);
  return q && q.branch === "core" && q.what === "install" ? (q.space ? `${q.space}/${q.chart}${q.project ? `@${q.project}` : ""}` : q.chart) : undefined;
}
