// Versions and ranges of alta.chart/0.1 (docs/standards/alta-chart-0.1.md §7). Pure.
//
// A version is semver: MAJOR.MINOR.PATCH, an optional pre-release (-rc.1) and build (+sha). A range is one comparator
// or several separated by a space, all of which must hold: >=, >, <=, <, =, and the shorthands ^1.2.3 (same major) and
// ~1.2.3 (same minor). No `||`, no `*`, no `x`. A pre-release only matches a range that names a pre-release of the
// same MAJOR.MINOR.PATCH.

export interface Version { major: number; minor: number; patch: number; pre: string[]; build?: string }

const VERSION_RE = /^(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/;
export const VERSION_PATTERN = VERSION_RE.source;

export function parseVersion(v: unknown): Version | null {
  const m = typeof v === "string" ? VERSION_RE.exec(v) : null;
  if (!m) return null;
  return { major: +m[1], minor: +m[2], patch: +m[3], pre: m[4] ? m[4].split(".") : [], ...(m[5] ? { build: m[5] } : {}) };
}
export const isVersion = (v: unknown) => parseVersion(v) !== null;

function cmpPre(a: string[], b: string[]): number {
  if (!a.length || !b.length) return a.length ? -1 : b.length ? 1 : 0; // a release is higher than its pre-releases
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i] === undefined) return -1;
    if (b[i] === undefined) return 1;
    const na = /^\d+$/.test(a[i]), nb = /^\d+$/.test(b[i]);
    if (na && nb) { const d = +a[i] - +b[i]; if (d) return Math.sign(d); continue; }
    if (na !== nb) return na ? -1 : 1;
    if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
  }
  return 0;
}

/** -1, 0 or 1; the build is ignored. Throws on a malformed version. */
export function compare(a: string | Version, b: string | Version): number {
  const x = typeof a === "string" ? parseVersion(a) : a, y = typeof b === "string" ? parseVersion(b) : b;
  if (!x || !y) throw new Error(`not a version: ${String(!x ? a : b)}`);
  return Math.sign(x.major - y.major) || Math.sign(x.minor - y.minor) || Math.sign(x.patch - y.patch) || cmpPre(x.pre, y.pre);
}

type Op = ">=" | ">" | "<=" | "<" | "=";
export interface Comparator { op: Op; v: Version }
const COMP_RE = /^(>=|<=|>|<|=|\^|~)?(.+)$/;

/** The comparators of a range, or null when it is not in the grammar. */
export function parseRange(r: unknown): Comparator[] | null {
  if (typeof r !== "string" || !r.trim() || r.length > 200 || /\|\||\*/.test(r)) return null;
  const out: Comparator[] = [];
  for (const tok of r.trim().split(/\s+/)) {
    const m = COMP_RE.exec(tok);
    const v = m ? parseVersion(m[2]) : null;
    if (!m || !v) return null;
    const op = m[1] ?? "=";
    if (op === "^") {
      const upper = v.major > 0 ? `${v.major + 1}.0.0` : v.minor > 0 ? `0.${v.minor + 1}.0` : `0.0.${v.patch + 1}`;
      out.push({ op: ">=", v }, { op: "<", v: parseVersion(upper)! });
    } else if (op === "~") out.push({ op: ">=", v }, { op: "<", v: parseVersion(`${v.major}.${v.minor + 1}.0`)! });
    else out.push({ op: op as Op, v });
  }
  return out;
}
export const isRange = (r: unknown) => parseRange(r) !== null;

/** Does a version satisfy a range? A malformed range or version never does. */
export function satisfies(version: string, range: string): boolean {
  const v = parseVersion(version), cs = parseRange(range);
  if (!v || !cs) return false;
  // A pre-release matches only a range that names a pre-release of the same MAJOR.MINOR.PATCH.
  if (v.pre.length && !cs.some(c => c.v.pre.length && c.v.major === v.major && c.v.minor === v.minor && c.v.patch === v.patch)) return false;
  return cs.every(c => {
    const d = compare(v, c.v);
    return c.op === ">=" ? d >= 0 : c.op === ">" ? d > 0 : c.op === "<=" ? d <= 0 : c.op === "<" ? d < 0 : d === 0;
  });
}

/** The highest version of a list that satisfies a range, or undefined. */
export function highest(versions: readonly string[], range: string): string | undefined {
  return versions.filter(v => satisfies(v, range)).sort((a, b) => compare(b, a))[0];
}
