// A bundle chart (kind `bundle`, RFC 0037, alta-chart-extensions-0.2 §3 "Bundles"): a whole service installed in one go. Its only
// content is a list of published charts, `requires.charts`, each installed as its own instance with its own release,
// role, values and needs. Nothing is copied: a bundle names its members, and the install plan installs the ones that
// are missing after one consent. Pure: no disk, no clock.

import type { Check } from "../steps/checks";
import { chartRoles, chartRequires, chartScope } from "../spaces/spaces";

/** The kind of a bundle chart. */
export const BUNDLE_KIND = "bundle";
/** How many members a bundle lists: 2 to 12. */
export const BUNDLE_MIN = 2;
export const BUNDLE_MAX = 12;
/** The kinds a member may be: never a system, a runtime or another bundle (no nesting). */
export const BUNDLE_MEMBER_KINDS = ["agent", "team", "module", "skill", "content"] as const;
/** What a bundle never has: it installs its members, and nothing of its own. */
export const BUNDLE_FORBIDDEN = ["agents", "automations", "skills", "services", "signins", "needs", "values", "mcp", "flows", "hooks", "repairs", "extensions", "main", "runtime", "models", "uses", "events", "knowledge", "connects", "package"] as const;

/** One member of a bundle: an entry of its `requires.charts`. */
export interface BundleMember { id: string; version?: string; optional?: boolean }

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);

/** Is this chart a bundle? */
export const isBundle = (c: { kind?: unknown } | null | undefined): boolean => c?.kind === BUNDLE_KIND;

/** The members of a bundle, in its order (the entries of `requires.charts`); empty for any other chart. */
export function bundleMembers(c: { kind?: unknown; requires?: unknown } | null | undefined): BundleMember[] {
  if (!isBundle(c) || !isObj(c?.requires) || !Array.isArray(c.requires.charts)) return [];
  return (c.requires.charts as unknown[]).filter((r): r is BundleMember => isObj(r) && typeof r.id === "string");
}

/**
 * The members this install leaves out: the optional ones the owner unticked (`without`). A member that is not optional
 * is always installed: leaving it out is refused by the server, never silently ignored.
 */
export const bundleChosen = (c: { kind?: unknown; requires?: unknown }, without: readonly string[] = []): BundleMember[] =>
  bundleMembers(c).filter(m => !(m.optional && without.includes(m.id)));

/**
 * The generated ready proofs of a bundle: one `chart { id, version }` per member that is not optional. Nothing to
 * declare, and nothing an author could not write (the check `chart` exists).
 */
export function bundleReady(c: { kind?: unknown; requires?: unknown }): Check[] {
  return bundleMembers(c).filter(m => !m.optional).map(m => ({ type: "chart", id: m.id, ...(m.version ? { version: m.version } : {}) }) as Check);
}

/** A bundle with its generated ready proofs (any other chart is returned as it is). */
export function withBundleProofs<C extends { kind?: unknown; requires?: unknown; proofs?: unknown }>(c: C): C {
  if (!isBundle(c)) return c;
  const proofs = isObj(c.proofs) ? c.proofs : {};
  return { ...c, proofs: { ...proofs, ready: bundleReady(c) } };
}

/** One problem of a bundle: its rule, its field, the words. */
export interface BundleProblem { rule: "chart.bundle" | "chart.bundle-roles"; field: string; msg: string; level?: "warning" }

/** A member as the reader knows it (the catalog, the index): what the rules read of it. */
export type KnownMember = { id: string; kind?: unknown; version?: unknown; space?: unknown; services?: unknown; hooks?: unknown; agents?: unknown };

/**
 * The problems of a bundle (rules `chart.bundle`, `chart.bundle-roles`). Alone, the shape: 2 to 12 members, each once,
 * no part, no agent, no capability, nothing of its own. With `others` (the charts the reader knows: the catalog, the
 * index), the members it knows too: each is of a kind a bundle may list, of a scope the bundle may hold, and no two of
 * them give the same role in the space (one of them would be refused at its install, `RoleTaken`).
 */
export function bundleProblems(c: Record<string, unknown>, others?: readonly KnownMember[]): BundleProblem[] {
  const out: BundleProblem[] = [];
  const say = (field: string, msg: string, rule: BundleProblem["rule"] = "chart.bundle") => out.push({ rule, field, msg });
  if (!isBundle(c)) return out;
  const has = (k: string) => { const v = c[k]; return Array.isArray(v) ? v.length > 0 : isObj(v) ? Object.keys(v).some(x => x !== "$comment") : v !== undefined && v !== null; };
  for (const k of BUNDLE_FORBIDDEN) if (has(k)) say(k, `a bundle installs its members and nothing of its own: it has no ${k}`);
  if (has("parts")) say("parts", "a bundle has no parts (\"parts\": [])");
  if (Array.isArray(c.capabilities) && c.capabilities.length) say("capabilities", "a bundle asks for no capability of its own: its members ask for theirs (\"capabilities\": [])");
  if (isObj(c.proofs) && Object.entries(c.proofs).some(([k, v]) => k !== "$comment" && (!Array.isArray(v) || v.length > 0))) say("proofs", "the ready proofs of a bundle are generated, one chart check per member: leave proofs out");
  const req = isObj(c.requires) ? c.requires : {};
  const list = Array.isArray(req.charts) ? (req.charts as unknown[]) : [];
  if (list.length < BUNDLE_MIN || list.length > BUNDLE_MAX) say("requires.charts", `a bundle lists ${BUNDLE_MIN} to ${BUNDLE_MAX} charts (${list.length} here)`);
  const seen = new Set<string>();
  const members = list.filter(isObj) as unknown as BundleMember[];
  members.forEach((m, i) => {
    if (typeof m.id !== "string") return;
    if (seen.has(m.id)) say(`requires.charts[${i}].id`, `${m.id} is listed twice`);
    seen.add(m.id);
  });
  if (members.length && members.every(m => m.optional)) say("requires.charts", "a bundle installs at least one member that is not optional");
  if (!others) return out;
  const known = new Map(others.map(o => [o.id, o]));
  const bundleScope = chartScope(c as never);
  const given = new Map<string, string>();
  members.forEach((m, i) => {
    const at = `requires.charts[${i}]`;
    const o = known.get(m.id);
    // A member the reader does not know is said by the reader that knows the whole catalog (the server greys it,
    // RequiresMissing; the registry checks it against its index): `alta lint` reads only the charts it is given.
    if (!o) return;
    if (!(BUNDLE_MEMBER_KINDS as readonly unknown[]).includes(o.kind)) { say(`${at}.id`, `${m.id} is a ${String(o.kind)} chart: a bundle lists ${BUNDLE_MEMBER_KINDS.join(", ")} charts`); return; }
    if (bundleScope === "machine" && chartScope(o as never) !== "machine") say(`${at}.id`, `${m.id} is installed once per space: a bundle of the machine scope cannot hold it`);
    for (const role of Object.keys(chartRoles(o))) {
      const first = given.get(role);
      if (first) say(`${at}.id`, `${m.id} and ${first} both give the role ${role} in the space: one of them would be refused at its install`, "chart.bundle-roles");
      else given.set(role, m.id);
    }
  });
  // A role a member requires is held by a member listed before it, or by an instance already in the space: said, not refused.
  members.forEach((m, i) => {
    const o = known.get(m.id);
    if (!o) return;
    for (const role of chartRequires(o)) {
      const by = given.get(role);
      const at = by ? members.findIndex(x => x.id === by) : -1;
      if (at > i) out.push({ rule: "chart.bundle-roles", field: `requires.charts[${i}].id`, msg: `${m.id} requires the role ${role}, given by ${by} listed after it: list ${by} first`, level: "warning" });
    }
  });
  return out;
}
