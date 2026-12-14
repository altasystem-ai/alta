// model { mind }: the runtime's default model thinks with that mind (claude, codex, gemini, local); with `primary` (RFC 0028), the default model, else only that the runtime can think with it. Answered by the bound
// runtime (alta-runtime §4); no profile, token or account leaves it.
import { helpers } from "../runtimes/index.mjs";
export { routedCheck as default } from "../runtimes/route.mjs";
/** The default model's name as the last model check read it ("provider/model"), or null. */
export const lastModel = () => helpers().lastModel?.() ?? null;
/** The verdict from the runtime's own status answer (pure: tested on its own). */
export const verdict = (mind, j) => helpers().verdict(mind, j);
export const forget = () => helpers().forget?.model?.();
