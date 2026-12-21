// The skills made on this machine (docs/standards/alta-skill-0.1.md §5), read only:
//
//   GET /api/skills                 { skills: [doc] }, each one its `skill.json`
//   GET /api/skills?space=<space>   { skills: SkillRow[], agents: SkillAgent[] }: as that space sees them, and its agents
//   GET /api/skills/<slug>/<n>?space=<space>   { slug, revision, text }: the SKILL.md of a revision that space sees
//
// A skill is given to an agent by the executor `skill.give`, through /api/runs like any step: a plan card, then the
// owner's agreement. The demo answers content/demo/skills.demo.json.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { send } from "../http.mjs";
import { DEMO } from "../lib/args.mjs";
import { agentDirectory } from "../lib/agent-directory.mjs";
import { core } from "../lib/core.mjs";
import { ROOT } from "../lib/paths.mjs";
import { listSkills, revisionDir, S } from "../skills/store.mjs";

const V = await core("skills/view.ts");
const { isSpaceId } = await core("spaces/space-id.ts");
const ONE = /^\/api\/skills\/([a-z0-9][a-z0-9-]{0,62})\/([1-9]\d{0,5})$/;

/** The agents of a space the machine's runtime holds, by the runtime's names; with them, the owner's own ones a skill names. */
async function agentsOf(space, docs) {
  const [{ runtimeOnMachine }, { sessionSpaces }] = await Promise.all([import("../runtimes/index.mjs"), import("../sessions/index.mjs")]);
  const rt = runtimeOnMachine();
  if (!rt) return [];
  const dir = agentDirectory(sessionSpaces, rt), all = new Map(dir.all().map(a => [a.name, a]));
  for (const name of docs.flatMap(d => [...d.revisions, ...(d.given ?? [])].map(x => x.agent)))
    if (name && !all.has(name)) { const a = dir.of(name); if (a) all.set(name, { name, ...a }); }
  return [...all.values()].filter(a => a.space === space)
    .map(a => ({ name: a.name, chart: a.ref.chart, agent: a.ref.agent, title: a.ref.title }));
}
const demo = () => JSON.parse(readFileSync(join(ROOT, "content/demo/skills.demo.json"), "utf8"));
const spaceOf = url => { const s = url.searchParams.get("space"); return s === null || isSpaceId(s) ? s : undefined; };

export default [
  { method: "GET", path: "/api/skills", handler: async (req, res, url) => {
    const space = spaceOf(url);
    if (space === undefined) return send(res, 400, { error: "space: a space's id" });
    const docs = DEMO ? demo().skills : listSkills();
    if (space === null) return send(res, 200, { skills: docs });
    const agents = DEMO ? demo().agents.filter(a => a.space === space).map(({ space: _, ...a }) => a) : await agentsOf(space, docs);
    send(res, 200, { skills: V.skillsIn(docs, space, agents), agents });
  } },
  { method: "GET", path: "/api/skills/", prefix: true, handler: async (req, res, url) => {
    const [, slug, n] = ONE.exec(url.pathname) ?? [], space = spaceOf(url);
    const doc = (DEMO ? demo().skills : listSkills()).find(d => d.slug === slug);
    const rev = doc?.revisions.find(r => r.n === Number(n) && (r.space === undefined || r.space === space));
    let text = DEMO ? demo().texts[slug] : undefined;
    if (rev && !DEMO) try { text = readFileSync(join(revisionDir(slug, rev.n), S.SKILL_FILE), "utf8"); } catch { /* answered 404 */ }
    if (!rev || text === undefined) return send(res, 404, { error: "no such skill" });
    send(res, 200, { slug, revision: rev.n, text });
  } },
];
