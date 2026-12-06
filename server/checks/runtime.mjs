// runtime { id, state?: "installed" | "alive" }: the runtime is installed (present, in its adapter's range) or alive
// (its own cheap status answers, on the loopback only). Answered by its adapter (alta-runtime §4, §8).
export { routedCheck as default } from "../runtimes/route.mjs";
