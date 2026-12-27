// The skills made on this machine as one space sees them (alta-skill-0.1 §5), over the owner's server: a page lists
// them, reads the text of a revision, and gives one to an agent through the executor `skill.give` (its plan card, then
// the owner's agreement: the client's `plan` and `agree`).
//
//   GET /api/skills?space=…              the skills of the space, the last changed first, and its agents
//   GET /api/skills/<slug>/<n>?space=…   the SKILL.md of a revision
//
//   skillsSource({ token })   the owner's server; skillsDemo() (testing/) without one.
import type { SkillAgent, SkillRevisionRow, SkillRow } from "../../../../core/skills/view";
import { callerOver, fetchTransport, type ClientOptions, type Transport } from "../client";

export { agentLabel } from "../../../../core/skills/view";
export type { SkillAgent, SkillRevisionRow, SkillRow };
export interface SkillsSource {
  list(space: string): Promise<{ skills: SkillRow[]; agents: SkillAgent[] }>;
  text(space: string, slug: string, revision: number): Promise<string>;
  mode(): "live" | "demo";
}

export function skillsSource(o: ClientOptions = {}): SkillsSource {
  const token = () => (typeof o.token === "function" ? o.token() : o.token) ?? "";
  return skillsSourceOver(fetchTransport(o), { token });
}
/** The same over any transport. A refusal is an AltaError: the server's `error` as written. */
export function skillsSourceOver(transport: Transport, o: { token?: () => string } = {}): SkillsSource {
  const call = callerOver(transport, o);
  const e = encodeURIComponent;
  return {
    list: space => call<{ skills?: SkillRow[]; agents?: SkillAgent[] }>("GET", `/api/skills?space=${e(space)}`).then(r => ({ skills: r.skills ?? [], agents: r.agents ?? [] })),
    text: (space, slug, n) => call<{ text: string }>("GET", `/api/skills/${e(slug)}/${n}?space=${e(space)}`).then(r => r.text),
    mode: () => "live",
  };
}
