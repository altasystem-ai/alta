// The skills made on this machine as one space sees them (docs/standards/alta-skill-0.1.md §5): who learned each
// revision, who has it, and the agents of the space it can be given to. Pure.

import type { SkillDoc } from "./store";

/** An agent of the space: `name`, the runtime's name for it, which `skill.give` takes. */
export interface SkillAgent { name: string; chart: string; agent: string; title: string | { en: string; fr: string } }
export interface SkillRevisionRow { n: number; at: string; flow?: string; agent?: SkillAgent }
export interface SkillRow {
  slug: string;
  description: string;
  /** The revision an agent of this space gets when none is named. */
  current: number;
  /** Newest first. */
  revisions: SkillRevisionRow[];
  /** Newest first; `newer`: a later revision than the one the agent has is `current`. */
  given: { agent: SkillAgent; revision: number; at: string; newer?: true }[];
}

/**
 * The store's skills a space sees, the last changed first. A revision an agent of another space learned is left out,
 * with the skill when nothing else is left; a revision no agent learned (a flow's) belongs to every space.
 */
export function skillsIn(docs: readonly SkillDoc[], space: string, agents: readonly SkillAgent[]): SkillRow[] {
  const byName = new Map(agents.map(a => [a.name, a]));
  const rows: SkillRow[] = [];
  for (const d of docs) {
    const mine = d.revisions.filter(r => r.space === undefined || r.space === space).sort((a, b) => b.n - a.n);
    if (!mine.length) continue;
    const current = mine.some(r => r.n === d.current) ? d.current : mine[0].n;
    rows.push({
      slug: d.slug, description: d.description, current,
      revisions: mine.map(r => { const a = r.agent ? byName.get(r.agent) : undefined; return { n: r.n, at: r.at, ...(r.flow ? { flow: r.flow } : {}), ...(a ? { agent: a } : {}) }; }),
      given: (d.given ?? []).flatMap(g => { const a = byName.get(g.agent); return a ? [{ agent: a, revision: g.revision, at: g.at, ...(g.revision < current ? { newer: true as const } : {}) }] : []; }).sort((a, b) => (a.at < b.at ? 1 : -1)),
    });
  }
  return rows.sort((a, b) => (a.revisions[0].at < b.revisions[0].at ? 1 : a.revisions[0].at > b.revisions[0].at ? -1 : a.slug.localeCompare(b.slug)));
}

/**
 * The name a page shows for an agent in a list: its title, then, when another agent of the list has the same title, its
 * chart, or the runtime's own name when the chart is the same too.
 */
export function agentLabel(a: SkillAgent, all: readonly SkillAgent[], lang: "en" | "fr"): string {
  const said = (x: SkillAgent) => (typeof x.title === "string" ? x.title : x.title[lang] || x.title.en);
  const same = all.filter(x => x.name !== a.name && said(x) === said(a));
  if (!same.length) return said(a);
  return `${said(a)} (${same.some(x => x.chart === a.chart) ? a.name : a.chart})`;
}
