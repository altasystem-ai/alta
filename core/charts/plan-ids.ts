// The ids of the steps an install plan generates (core/charts/plan.ts). On their own, with no import, so that any
// layer above reads them without loading the plan.

/**
 * Is this a step id the install plan generates (RFC 0003 §2): `consent`, `project` (a project instance's folder, RFC 0029 §4), `requires-<chart>`, `member-<chart>` (a bundle's, RFC 0037), `need-<id>`, `value-<id>`,
 * `signin-<id>` (and `signin-need-…`), `part-<id>` (and `part-bind-need-<id>`, `part-main`), `place-<agent>` (its own place on its channel, RFC 0087), `retire-<id>` (a part an upgrade takes away), `ready-<n>`? These ids
 * are a contract: the machine's todos, the saves and the renderers name them.
 */
export const isGeneratedStepId = (id: unknown): boolean => typeof id === "string" && /^(consent|project|ready-[1-9][0-9]*|(requires|member|need|value|signin|part|place|retire)-[a-z0-9][a-z0-9-]*)$/.test(id);
