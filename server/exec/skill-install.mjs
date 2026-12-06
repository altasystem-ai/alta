// Executor skill.install: installs one skill (@owner/slug) for the Daemon, through the bound runtime's verb
// `agent.render` with `skills` only, agent `main` (alta-runtime §4): { agent, skills: [{ id }] }, `id` the hub
// reference the runtime fetches itself (no `dir`: nothing unpacked by the server). Proof: the `skill { name }` check.

import { routed } from "../runtimes/route.mjs";

export default routed("skill.install", "agent.render", a => ({ agent: "main", skills: [{ id: a.ref }] }));
