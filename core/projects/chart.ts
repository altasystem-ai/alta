// What a chart of scope `project` may say (RFC 0029 §3, §4; alta-chart-0.1 §3b, §9): the rules `chart.project-scope`,
// `chart.project-kit` and `chart.project-mark`. Pure; core/charts/chart.ts calls them. A project chart creates no agent:
// values, needs, sign-ins, `external`, automations an agent of the space runs in the project (RFC 0047), parts whose
// executors act for the project, proofs and `requires.charts` only.

import { needRefOf, needsOf } from "../charts/needs";
import { kitById, KIT_IDS } from "./kits";
import { chartRequires } from "../spaces/spaces";

/** The executors that act for a project: the only ones a project chart's parts may name. */
export const PROJECT_EXECUTORS = ["project.kit", "automation.enable"] as const;
/** Those only a project chart names. */
export const PROJECT_ONLY_EXECUTORS = ["project.kit"] as const;
/** The render marks of a project instance (alta-chart §9): its id, its title, its real path (given to executors only). */
export const PROJECT_RENDER_NAMES = ["project", "project_title", "project_path"] as const;
/** What a project chart never declares. */
export const PROJECT_FORBIDDEN = ["agents", "mcp", "flows", "services", "hooks"] as const;
/** The most minds a part `project.kit` names. */
export const MAX_KIT_MINDS = 4;

export interface ProjectChartProblem { rule: "chart.project-scope" | "chart.project-kit" | "chart.project-mark"; field: string; msg: string }

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const listed = (x: unknown) => (Array.isArray(x) ? x.length > 0 : isObj(x) && Object.keys(x).some(k => k !== "$comment"));

/** Whether a chart says the scope `project`. */
export const isProjectChart = (c: { space?: unknown } | null | undefined): boolean => isObj(c?.space) && c!.space.scope === "project";

/** The role an automation of a project chart names as its agent (`role:<role>`), or undefined. */
export const roleRefOf = (x: unknown): string | undefined => (typeof x === "string" ? /^role:([a-z][a-z0-9-]{1,31})$/.exec(x)?.[1] : undefined);

/**
 * The problems of a chart about projects: a project chart that declares what it may not (`chart.project-scope`), a
 * part that does not act for a project, an automation with no role of the space to run it or no part to create it, a
 * space or machine chart that names `project.kit`, and a `project.kit` part's own arguments (`chart.project-kit`: a kit of the list, `minds` a list of `need:<id>` of kind mind).
 */
export function chartProjectProblems(c: { space?: unknown; parts?: unknown; needs?: unknown; automations?: unknown; [k: string]: unknown }): ProjectChartProblem[] {
  const out: ProjectChartProblem[] = [];
  const say = (rule: ProjectChartProblem["rule"], field: string, msg: string) => out.push({ rule, field, msg });
  const project = isProjectChart(c);
  const parts = Array.isArray(c.parts) ? (c.parts as { id?: unknown; do?: unknown; args?: unknown }[]) : [];
  if (project) {
    for (const k of PROJECT_FORBIDDEN) if (listed(c[k])) say("chart.project-scope", k, `a project chart declares no ${k}: put it in a chart of space scope`);
    const s = c.space as Record<string, unknown>;
    if (s.roles !== undefined) say("chart.project-scope", "space.roles", "a project chart gives no role: one lead and one technical lead per space are agents of space charts");
    if (s.uses !== undefined) say("chart.project-scope", "space.uses", "a project chart uses no shared server of its space");
    parts.forEach((p, i) => {
      if (typeof p?.do === "string" && !(PROJECT_EXECUTORS as readonly string[]).includes(p.do)) say("chart.project-scope", `parts[${i}].do`, `${p.do} does not act for a project: a project chart's parts are ${PROJECT_EXECUTORS.join(", ")}`);
    });
    const requires = chartRequires(c);
    (Array.isArray(c.automations) ? c.automations as unknown[] : []).forEach((a, i) => {
      if (!isObj(a)) return;
      const role = roleRefOf(a.agent), at = `automations[${i}]`;
      if (role === undefined) say("chart.project-scope", `${at}.agent`, `${String(a.agent)}: a project chart has no agent of its own, write "role:<role>", a role of its space`);
      else if (!requires.includes(role)) say("chart.project-scope", `${at}.agent`, `the role ${role} is not in space.requires: add it, so that the space has an agent that holds it`);
      for (const k of Object.keys(a)) if (k.startsWith("x-")) say("chart.project-scope", `${at}.${k}`, "an automation of a project is started by its schedule only");
      if (!parts.some(p => p?.do === "automation.enable" && isObj(p.args) && p.args.key === a.key)) say("chart.project-scope", at, `no part creates it: add a part { "do": "automation.enable", "args": { "key": "${String(a.key)}" } }`);
    });
  } else parts.forEach((p, i) => {
    if (typeof p?.do === "string" && (PROJECT_ONLY_EXECUTORS as readonly string[]).includes(p.do)) say("chart.project-scope", `parts[${i}].do`, `${p.do} acts in a project's folder: only a chart of scope project names it (space.scope: "project")`);
  });
  const needs = needsOf(c);
  parts.forEach((p, i) => {
    if (p?.do !== "project.kit") return;
    const a = isObj(p.args) ? p.args : {};
    if (!kitById(a.kit)) say("chart.project-kit", `parts[${i}].args.kit`, `${String(a.kit)} is not a kit of this engine (${KIT_IDS.join(", ")})`);
    if (a.minds !== undefined) {
      if (!Array.isArray(a.minds) || !a.minds.length || a.minds.length > MAX_KIT_MINDS) say("chart.project-kit", `parts[${i}].args.minds`, `a list of 1 to ${MAX_KIT_MINDS} needs, "need:<id>"`);
      else {
        a.minds.forEach((m, j) => {
          const n = needRefOf(m);
          if (n === undefined) say("chart.project-kit", `parts[${i}].args.minds[${j}]`, `${String(m)}: a need of the chart, "need:<id>"`);
          else if (needs[n]?.kind !== "mind") say("chart.project-kit", `parts[${i}].args.minds[${j}]`, `${n} is not a mind need of this chart`);
        });
        if (new Set(a.minds).size !== a.minds.length) say("chart.project-kit", `parts[${i}].args.minds`, "a need is listed twice");
      }
    }
  });
  return out;
}

/**
 * The project marks of one text the chart ships (an agent's file, a README): `{{project_path}}` is never shown to the
 * owner nor given to an agent (`chart.project-mark`: show `{{project_title}}`); `{{project}}` and `{{project_title}}`
 * get a value only in a project chart.
 */
export function projectMarkProblems(file: string, text: string, projectChart: boolean): ProjectChartProblem[] {
  const out: ProjectChartProblem[] = [];
  for (const m of text.matchAll(/\{\{\s*(project(?:_title|_path)?)\s*\}\}/g)) {
    if (m[1] === "project_path") out.push({ rule: "chart.project-mark", field: "", msg: `${file}: {{project_path}} is given to executors only, never in a text: show {{project_title}}` });
    else if (!projectChart) out.push({ rule: "chart.project-mark", field: "", msg: `${file}: {{${m[1]}}} gets a value only in a chart of scope project` });
  }
  return out;
}
