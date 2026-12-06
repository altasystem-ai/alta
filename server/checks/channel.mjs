// channel { id, state? }: a chat channel of the runtime has an account (configured), and no pairing request waits
// (paired). Answered by the bound runtime (alta-runtime §4); never an account id, a sender or a code.
import { helpers } from "../runtimes/index.mjs";
export { routedCheck as default } from "../runtimes/route.mjs";
/** Tests reset the runtime's cache between two states of the fake. */
export const forget = () => helpers().forget?.channel?.();
