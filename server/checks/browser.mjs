// browser { site }: the agent's own browser keeps a session for a site (RFC 0038 §2). Answered by the bound runtime,
// which owns that browser: it reads, read only, when the site's persistent cookies expire, never their values.
export { routedCheck as default } from "../runtimes/route.mjs";
