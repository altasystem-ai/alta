// Executor skill.install: installs one skill (@owner/slug) for the Daemon, through the bound runtime's verb
// `agent.render` with `skills` only, agent `main` (alta-runtime §4): { chart?, agent, skills: [{ id }], owner? }, `id`
// the hub reference the runtime fetches itself (no `dir`: nothing unpacked by the server). `chart`: the chart whose part
// installs it (core/charts/plan.ts adds it to the step); with it, `owner` is that chart's label { chart, revision }
// from its release (alta-runtime §3.2), so the runtime labels the skill. Proof: the `skill { name }` check.

import { chartOwner } from "../runtimes/render-input.mjs";
import { routed } from "../runtimes/route.mjs";

const owned = (chart, space) => { const owner = chartOwner(chart, space); return owner ? { chart, owner } : {}; };

export default routed("skill.install", "agent.render", a => ({ ...owned(a.chart, a.space), agent: "main", skills: [{ id: a.ref }] }));
