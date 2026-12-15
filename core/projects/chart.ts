// What a chart of scope `project` may say (RFC 0029 §3, §4; alta-chart-0.1 §3b, §9): the rules `chart.project-scope`,
// `chart.project-kit` and `chart.project-mark`. Pure; core/charts/chart.ts calls them. A project chart owns no object
// of the runtime: values, needs, sign-ins, `external`, parts whose executors act inside the project's folder, proofs
// and `requires.charts` only.

import { needRefOf, needsOf } from "../charts/needs";
import { kitById, KIT_IDS } from "./kits";

/** The executors that act inside a project's folder: the only ones a project chart's parts may name. */
export const PROJECT_EXECUTORS = ["project.kit"] as const;
/** The render marks of a project instance (alta-chart §9): its id, its title, its real path (given to executors only). */
export const PROJECT_RENDER_NAMES = ["project", "project_title", "project_path"] as const;
/** What a project chart never declares: it owns no object of the runtime. */
export const PROJECT_FORBIDDEN = ["agents", "automations", "mcp", "flows", "services", "hooks"] as const;
/** The most minds a part `project.kit` names. */
export const MAX_KIT_MINDS = 4;

export interface ProjectChartProblem { rule: "chart.project-scope" | "chart.project-kit" | "chart.project-mark"; field: string; msg: string }

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const listed = (x: unknown) => (Array.isArray(x) ? x.length > 0 : isObj(x) && Object.keys(x).some(k => k !== "$comment"));

/** Whether a chart says the scope `project`. */
export const isProjectChart = (c: { space?: unknown } | null | undefined): boolean => isObj(c?.space) && c!.space.scope === "project";

/**
 * The problems of a chart about projects: a project chart that declares what it may not (`chart.project-scope`), a
 * part that does not act in a project, a space or machine chart that names `project.kit`, and a `project.kit` part's
 * own arguments (`chart.project-kit`: a kit of the list, `minds` a list of `need:<id>` of kind mind).
 */
export function chartProjectProblems(c: { space?: unknown; parts?: unknown; needs?: unknown; [k: string]: unknown }): ProjectChartProblem[] {
  const out: ProjectChartProblem[] = [];
  const say = (rule: ProjectChartProblem["rule"], field: string, msg: string) => out.push({ rule, field, msg });
  const project = isProjectChart(c);
  const parts = Array.isArray(c.parts) ? (c.parts as { id?: unknown; do?: unknown; args?: unknown }[]) : [];
  if (project) {
    for (const k of PROJECT_FORBIDDEN) if (listed(c[k])) say("chart.project-scope", k, `a project chart declares no ${k}: it owns no object of the runtime (put the agents in a chart of space scope)`);
    const s = c.space as Record<string, unknown>;
    if (s.roles !== undefined) say("chart.project-scope", "space.roles", "a project chart gives no role: one lead and one technical lead per space are agents of space charts");
    if (s.uses !== undefined) say("chart.project-scope", "space.uses", "a project chart uses no shared server of its space");
    parts.forEach((p, i) => {
      if (typeof p?.do === "string" && !(PROJECT_EXECUTORS as readonly string[]).includes(p.do)) say("chart.project-scope", `parts[${i}].do`, `${p.do} does not act in a project's folder: a project chart's parts are ${PROJECT_EXECUTORS.join(", ")}`);
    });
  } else parts.forEach((p, i) => {
    if (typeof p?.do === "string" && (PROJECT_EXECUTORS as readonly string[]).includes(p.do)) say("chart.project-scope", `parts[${i}].do`, `${p.do} acts in a project's folder: only a chart of scope project names it (space.scope: "project")`);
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
