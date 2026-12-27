// The owner label of an object a chart made (alta-runtime §3.2), the same for every adapter: { chart, revision, space?,
// project? }. `space`: the instance's (RFC 0020 §5), absent for the machine scope and `default`; `project`: a project
// instance's (RFC 0047), always with its space.

const CHART_ID = /^[a-z][a-z0-9-]{1,40}$/;
const SPACE_ID = /^[a-z][a-z0-9-]{1,31}$/;

/** A well-formed owner label, or null. */
export function ownerOf(x) {
  if (!x || typeof x !== "object" || Array.isArray(x)) return null;
  if (Object.keys(x).some(k => k !== "chart" && k !== "revision" && k !== "space" && k !== "project")) return null;
  if (typeof x.chart !== "string" || !CHART_ID.test(x.chart)) return null;
  if (!Number.isInteger(x.revision) || x.revision < 1) return null;
  if (x.space !== undefined && (typeof x.space !== "string" || !SPACE_ID.test(x.space))) return null;
  if (x.project !== undefined && (typeof x.project !== "string" || !SPACE_ID.test(x.project) || x.space === undefined)) return null;
  return { chart: x.chart, revision: x.revision, ...(x.space !== undefined ? { space: x.space } : {}), ...(x.project !== undefined ? { project: x.project } : {}) };
}
