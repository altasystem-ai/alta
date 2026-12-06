// permission { name }: the runtime's app on this Mac has a macOS permission. Answered by the bound runtime
// (alta-runtime §4); never a node id or a device name.
import { helpers } from "../runtimes/index.mjs";
export { routedCheck as default } from "../runtimes/route.mjs";
export const KEYS = helpers().KEYS ?? {};
export const macNode = j => helpers().macNode(j);
export const forget = () => helpers().forget?.permission?.();
