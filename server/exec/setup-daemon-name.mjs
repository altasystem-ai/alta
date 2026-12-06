// Executor setup.daemon-name: gives the Daemon (the runtime's agent `main`) the name the player chose, through the
// bound runtime's verb `agent.render { agent: "main", name }` (alta-runtime §4). The undo gives the name before back.
// Proof: `verify` here; the `identity` check.

import { routed } from "../runtimes/route.mjs";

export const NAME = /^[\p{L}\p{N}][\p{L}\p{N} .'_-]{0,39}$/u;

export default routed("setup.daemon-name", "agent.render", a => ({ agent: "main", name: typeof a.name === "string" ? a.name.trim() : a.name }));
