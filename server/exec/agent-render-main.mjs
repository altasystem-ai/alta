// Executor agent.render-main: gives the runtime's own main agent its name, through the bound runtime's verb
// `agent.render { agent: "main", name }` (alta-runtime §3). It is the part `main` a system chart's field `main`
// generates (alta-chart §9, "The main agent"); the undo gives the name before back. Proof: `verify` here; the
// `identity` check.

import { routed } from "../runtimes/route.mjs";

export default routed("agent.render-main", "agent.render", a => ({ agent: "main", name: typeof a.name === "string" ? a.name.trim() : a.name }));
