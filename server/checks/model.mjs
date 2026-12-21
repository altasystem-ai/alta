// model { mind, primary? }: the runtime can think with that mind (claude, codex, gemini, antigravity, local); with primary, its
// default model does (RFC 0028 §4). Answered by the bound runtime (alta-runtime §4); no profile, token, key or account
// leaves it.
import { helpers } from "../runtimes/index.mjs";
export { routedCheck as default } from "../runtimes/route.mjs";
/** The default model's name as the last model check read it ("provider/model"), or null. */
export const lastModel = () => helpers().lastModel?.() ?? null;
/** The verdict from the runtime's own status answer (pure: tested on its own). */
export const verdict = (mind, j, o) => helpers().verdict(mind, j, o);
export const forget = () => helpers().forget?.model?.();
