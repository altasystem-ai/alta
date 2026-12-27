// skill { name }: a skill is installed. Answered by the bound runtime (alta-runtime §4), with the server's cached list
// when it gives one (`env.skills`).
import { helpers } from "../runtimes/index.mjs";
export { routedCheck as default } from "../runtimes/route.mjs";
/**
 * A cached lister of the runtime's installed skills: () → Promise<Set<string> | null>. `program`: tests name theirs. A
 * runtime whose adapter lists none (its check reads the skill itself) answers null: not read.
 */
export const skillLister = program => helpers().skillLister?.(program ?? helpers().program) ?? (async () => null);
/** The next check reads the skills again: after a run that wrote (a module's install copies its skills). */
export const forget = () => helpers().forget?.skill?.();
