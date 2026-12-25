// What the server may do beyond reading, each turned on by the owner with a flag; all off by default.
//
//   ask      --allow-ask      send a prepared message to an agent (approved by the owner on 4/12)
//   install  --allow-install  store installs and quest actions that write to the runtime or Alta
//   setup    --allow-setup    first-run installation (the Mac app only)
//   forge    --allow-forge    send a world description to the Claude API (world creator)
//   pay      --allow-pay      buying store items (stays off until the owner's decision P3 is built)
//   repair   --allow-repair   the guard loop may run a repair the owner granted (alta.grants/0.1); off: every repair is asked
//   flows    --allow-flows    start, answer and cancel runs of flows, approve a flow's scripts, send files for them
//                             (alta-flow-0.1 §12); reading flows and runs never needs it
//   projects --allow-projects start a project's development team on a request (project.run, RFC 0029 §6): the coding
//                             tool runs in the project's folder as the owner, may change its code and run its commands
//   phone-files --allow-phone-files  link a phone to adb and put files in its gallery (phone.link, phone.push, RFC 0036
//                             §7); a flow's step puts files only on a phone linked this way
//
// Hosted mode opens `ask` and `install` by default (the VM is the player's own, disposable): `--no-ask` and
// `--no-install` close them. A demo has none, whatever its flags (play.sh and the Mac app give some to every server they
// start): what it shows is invented, what an action would reach is the owner's. The sandbox keeps them for the tests,
// whose programs are all fakes. The plan card and the player's agreement stay required for every run.

import { DEMO, flag } from "./args.mjs";
import { HOSTED } from "./mode.mjs";
import { SANDBOX } from "./sandbox.mjs";

export const CAP_NAMES = ["ask", "setup", "install", "forge", "pay", "repair", "flows", "projects", "phone-files"];
/** The capabilities of a server started so: `has(flag)` says whether a flag was given. */
export const capsOf = ({ demo, sandbox, hosted, has }) => Object.freeze(Object.fromEntries(CAP_NAMES.map(n => [n,
  (!demo || sandbox) && (has(`--allow-${n}`) || (hosted && (n === "ask" || n === "install") && !has(`--no-${n}`)))])));

export const CAPS = capsOf({ demo: DEMO, sandbox: SANDBOX, hosted: HOSTED, has: flag });
export const ALLOW_ASK = CAPS.ask;

/**
 * The answer to a request whose capability is off: 403 `{ error: "turned off", cap, flag }`. The word `turned off`
 * says the owner of this server turned the action off (it was started without the flag), never that this server or
 * this version cannot do it (404 `not in this version`, 409 `unsupported`): the page says so in its own words. A demo
 * says `demo: true` and no flag: none would turn it on.
 */
export const TURNED_OFF = "turned off";
export const turnedOff = cap => ({ error: TURNED_OFF, cap, ...(DEMO && !SANDBOX ? { demo: true } : { flag: `--allow-${cap}` }) });
