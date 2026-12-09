// Executor agent.message: sends a prepared message to an agent, through the bound runtime's verb `send` (alta-runtime
// §4). The text reaches the runtime on its standard input, never in argv. It changes the live system (a session of the
// agent): capability `ask`, refused unless the owner started the server with --allow-ask (or on a hosted machine).

import { routed } from "../runtimes/route.mjs";

export const AGENTS = new Set(["main", "architect", "operator", "reviewer", "guardian"]);
export const MAX_TEXT = 4000;

export default routed("agent.message", "send", a => ({ agent: a.agent, text: a.text }));
