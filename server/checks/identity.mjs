// identity {}: the Daemon has a name, in the runtime's files or its config. Answered by the bound runtime
// (alta-runtime §4); the result never carries the name read from the runtime's config.
import { helpers } from "../runtimes/index.mjs";
export { routedCheck as default } from "../runtimes/route.mjs";
/** The Daemon's name shown in the game, or null when none. */
export const identityName = home => helpers().identityName?.(home) ?? null;
export const configNamed = program => helpers().configNamed?.(program) ?? null;
