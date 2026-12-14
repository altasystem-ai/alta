// The uid of an instance's generated quest (alta-onboarding-0.3, "A chart's install"; RFC 0020 §3): what the server
// renders an installed chart's plan as, and what a client asks for. Pure.

/**
 * The uid of a chart's generated quest (`install`, `remove`, `rollback`) in a branch: `<branch>.<chart>.<what>` for an
 * instance of the machine scope or of the space `default` (their objects keep bare names, RFC 0020 §5), and
 * `<branch>.<space>.<chart>.<what>` for an instance of any other space. A space id and a chart id hold no dot, so the
 * number of segments tells the two apart.
 */
export function chartQuestUid(chart: string, space?: string, what: "install" | "remove" | "rollback" = "install", branch = "core"): string {
  return space && space !== "default" && space !== "machine" ? `${branch}.${space}.${chart}.${what}` : `${branch}.${chart}.${what}`;
}

const INSTANCE_QUEST = /^([a-z0-9_][a-z0-9_-]*)\.(?:([a-z][a-z0-9-]{1,31})\.)?([a-z0-9][a-z0-9-]{0,63})\.(install|remove|rollback)$/;
/**
 * The instance a generated quest's uid names, with its branch and what it does: `{ branch, chart, space?, what }`, or
 * undefined. `space` is absent for the machine scope and `default` (chartQuestUid).
 */
export function chartQuestOf(uid: unknown): { branch: string; chart: string; space?: string; what: "install" | "remove" | "rollback" } | undefined {
  const m = typeof uid === "string" ? INSTANCE_QUEST.exec(uid) : null;
  if (!m || m[2] === "default" || m[2] === "machine") return undefined;
  return { branch: m[1], chart: m[3], ...(m[2] ? { space: m[2] } : {}), what: m[4] as "install" | "remove" | "rollback" };
}

/**
 * The instance whose generated install quest a uid names (`core.<chart>.install`, `core.<space>.<chart>.install`: the
 * branch the server renders installs in), as `<chart>` or `<space>/<chart>`, or undefined. A guide may play it for any
 * chart of the server's catalog, installed or not: the client asks for it (GET /api/game?install=<chart> or
 * <space>/<chart>) and the server renders it, its consent first (alta-onboarding-0.3, "A chart's install").
 */
export function installQuestChart(uid: unknown): string | undefined {
  const q = chartQuestOf(uid);
  return q && q.branch === "core" && q.what === "install" ? (q.space ? `${q.space}/${q.chart}` : q.chart) : undefined;
}

