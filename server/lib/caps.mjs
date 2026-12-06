// What the server may do beyond reading, each turned on by the owner with a flag; all off by default.
//
//   ask      --allow-ask      send a prepared message to an agent (approved by the owner on 4/12)
//   install  --allow-install  store installs and quest actions that write to the runtime or Alta
//   setup    --allow-setup    first-run installation (the Mac app only)
//   forge    --allow-forge    send a world description to the Claude API (world creator)
//   pay      --allow-pay      buying store items (stays off until the owner's decision P3 is built)
//   repair   --allow-repair   the guard loop may run a repair the owner granted (alta.grants/0.1); off: every repair is asked
//
// Hosted mode opens `ask` and `install` by default (the VM is the player's own, disposable): `--no-ask` and
// `--no-install` close them. The plan card and the player's agreement stay required for every run.

import { flag } from "./args.mjs";
import { HOSTED } from "./mode.mjs";

export const CAP_NAMES = ["ask", "setup", "install", "forge", "pay", "repair"];
const on = name => flag(`--allow-${name}`) || (HOSTED && (name === "ask" || name === "install") && !flag(`--no-${name}`));

export const CAPS = Object.freeze(Object.fromEntries(CAP_NAMES.map(n => [n, on(n)])));
export const ALLOW_ASK = CAPS.ask;
