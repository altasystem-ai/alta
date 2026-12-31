#!/usr/bin/env node
// The local server of Alta OS. Same security model as Alta's onboarding server.py: bound to 127.0.0.1 only, a random
// token in the address (sent back as a header on every API call), exact Host and Origin checks, a whitelisted save
// body, no secret ever sent to the browser. It only READS the system map; it writes nothing but the game's own save.
//
//   node server/server.mjs [--port 8790 | --port 0 | --port kept] [--packaged] [--map FILE] [--demo] [--open] [--allow-ask|install|setup|forge|pay|repair|flows|projects] [--hosted] [--ui DIR] [--app DIR]…
//   node server/server.mjs --guard-once [--allow-repair]     one round of the guard loop (charts/guard.mjs), then exit
//
// --port 0: a free port picked by the system. --port kept: the port this machine keeps from launch to launch
// (lib/port.mjs; the Mac app and play.sh), so the address of Alta's tools the agents hold stays valid. --packaged: started by the Mac app (lib/args.mjs); the address goes to
// the app over IPC ({ type: "server-ready", port, url }).
// --hosted (or ALTA_MODE=hosted): the machine of one owner in the cloud, behind the gateway (lib/mode.mjs).
// --ui DIR: serve the static files of DIR (absolute, with an index.html) at `/` instead of Alta OS's page
// (desktop/ui-dist): another interface over the same server, routes and security checks.
// --app DIR (repeatable): an app for Alta OS (alta-app.json and its page) besides those of apps/, served under
// /apps/<app id>/ (lib/apps.mjs, rfcs/0017). Ignored by the Mac app's server (--packaged).
//
// This file only starts things: http.mjs (checks, static files), routes/ (the API), game.mjs (what the game reads),
// save.mjs, checks/ (read-only checks), lib/ (options, paths, capabilities, where programs are).

import { createServer } from "node:http";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { spawn } from "node:child_process";
import { DEMO, PACKAGED, PORT, PORT_KEPT, flag, opt } from "./lib/args.mjs";
import { listenKept } from "./lib/port.mjs";
import { DESKTOP_UI, HOME, MAP, UI_DIR, runtimeProfileProblem, uiDirProblem } from "./lib/paths.mjs";
import { APPS } from "./lib/apps.mjs";
import { CAPS } from "./lib/caps.mjs";
import { refreshFound } from "./lib/found.mjs";
import { BIND, HOSTED, MODE, PUBLIC_ORIGIN, modeProblems, setListenPort } from "./lib/mode.mjs";
import { deviceProblems } from "./devices/access.mjs";
import { decisionsChanged } from "./devices/index.mjs";
import { assertSandbox } from "./lib/sandbox.mjs";
import { ensureTarget, ensureServerDir } from "./lib/target.mjs";
import { TOKEN, handler } from "./http.mjs";
import { routes } from "./routes/index.mjs";
import { answerStep, resumeFlows } from "./routes/flows.mjs";
import { queueSoon, startDecisions } from "./decisions/build.mjs";
import { noteBlockAnswer } from "./decisions/store.mjs";
import { ownerLang, ownerZone } from "./charts/tell.mjs";
import { alertSender } from "./alerts/alerts.mjs";
import { setDocumentWriter, threads } from "./threads/index.mjs";
import { findControlUi, warm } from "./game.mjs";
import { ensureAltaOs, linkCommands, repointToCopy } from "./lib/alta-os.mjs";
import { setShell } from "./lib/sysdialog.mjs";
import { tellShell } from "./charts/going.mjs";
import { startUpdates } from "./lib/updater.mjs";
import { writeHandshake } from "./lib/handshake.mjs";
import { DEFAULT_SPACE } from "./spaces/paths.mjs";
import { ensureKnowledge, onBlockChange, openSpace, purgeRemoved, waitingBlockSources, writeThreadResult } from "./knowledge/store.mjs";
import { resume as resumeMeaning } from "./knowledge/meaning.mjs";
import { listSpaces } from "./spaces/paths.mjs";

export { cleanSave } from "./save.mjs";

const server = createServer(handler(routes));

const main = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
const GUARD = flag("--guard-once");
// Another interface: its folder is checked before anything starts.
if (main && !GUARD && UI_DIR !== null) {
  const problem = uiDirProblem(UI_DIR);
  if (problem) { console.error(problem); process.exit(2); }
}
// The runtime's profile (alta-runtime §2.3): a malformed name stops the start.
if (main && runtimeProfileProblem()) { console.error(runtimeProfileProblem()); process.exit(2); }
// The port (--port, or ALTA_PORT): a whole number from 0 to 65535, said in words rather than a stack from listen.
if (main && !PORT_KEPT && !(Number.isInteger(PORT) && PORT >= 0 && PORT <= 65535)) {
  console.error("The port must be a whole number from 0 to 65535 (--port, or ALTA_PORT).");
  process.exit(2);
}
// API tests run a sandboxed server without a built page; the guard loop serves no page.
if (main && !GUARD && UI_DIR === null && !existsSync(join(DESKTOP_UI, "index.html")) && process.env.ALTA_SANDBOX !== "1") {
  console.error("desktop/ui-dist/ is missing: run `npm run build` first.");
  process.exit(2);
}
// The apps (rfcs/0017): one left out is said; two with one id stop the start.
if (main && !GUARD) {
  for (const p of APPS.problems) console.error(`app left out: ${p}`);
  if (APPS.fatal.length) { console.error(APPS.fatal.join("\n")); process.exit(2); }
}
if (main) {
  // Started by the Mac app (Electron run as node): the programs this server runs must be plain programs again.
  delete process.env.ELECTRON_RUN_AS_NODE;
  // The app is our parent: when it goes (even after a crash), so does the server.
  if (process.send) process.on("disconnect", () => process.exit(0));
  const problems = [...modeProblems(), ...deviceProblems()];
  if (problems.length) { console.error(problems.join("\n")); process.exit(2); }
  assertSandbox({ home: HOME });
  // This machine's name (RFC 0004 §8): written once when system.toml has none (never in --demo); the guard round
  // writes it too. A name that is there and is not one is kept, and said here.
  const named = ensureTarget();
  if (named.wrote) console.log(`This machine is named ${named.target} (target in ~/.config/alta/system.toml; you may rename it).`);
  else if (named.problem && !DEMO) console.error(named.problem);
  // Where the guard job finds the server (alta-chart §13): this server's own folder, written when absent or gone.
  const placed = ensureServerDir();
  if (placed.wrote) console.log(`The guard job runs the server in ${placed.dir} (server_dir in ~/.config/alta/system.toml).`);
  else if (placed.problem && !DEMO) console.error(placed.problem);
  // Spaces (RFC 0020): the spaces file and the release records of space scope under `default`, migrated once.
  if (!DEMO) {
    try {
      const { migrateSpaces } = await import("./spaces/migrate.mjs");
      const m = migrateSpaces();
      if (m.moved.length) console.log(`Spaces: ${m.moved.join(", ")} moved to the space default.`);
    } catch (e) { console.error(`Spaces could not be migrated: ${e.message}`); }
  }
  // What the space `default` knows (RFC 0021): an empty knowledge folder and profile at the first start (never in --demo).
  if (!DEMO && !GUARD) { try { ensureKnowledge(openSpace(DEFAULT_SPACE)); } catch (e) { console.error(`the knowledge of the space ${DEFAULT_SPACE} could not be made: ${e.message}`); } }
  if (GUARD) {
    // The guard loop: read the alive proofs, run only what the owner granted (with --allow-repair), write the ledger.
    const { guardOnce } = await import("./charts/guard.mjs");
    // What the runtime said since the last round, and today's caps for it (alta-runtime §3.7).
    await (await import("./runtimes/listen.mjs")).machineListener().then(l => l.listen());
    const alerts = await (await import("./alerts/alerts.mjs")).machineAlerts();
    const began = Date.now(), times = /** @type {[string, number][]} */ ([]);
    const rows = await guardOnce({ caps: CAPS, timed: (what, ms) => times.push([what, ms]) });
    const s = ms => `${Math.round(ms / 1000)} s`, slow = times.filter(([, ms]) => ms >= 1000).sort((a, b) => b[1] - a[1]).slice(0, 3);
    for (const r of /** @type {Array<{ status: string, chart: string, proof: string, decision?: string, result?: string }>} */ (rows)) if (r.status !== "not-due") console.log(`${r.status === "pass" ? "ok  " : "fail"} ${r.chart} ${r.proof}${r.decision ? ` → ${r.decision}${r.result ? ` (${r.result})` : ""}` : ""}`);
    console.log(`guard: ${rows.length} proof(s), automatic repairs ${CAPS.repair ? "on" : "off (--allow-repair)"}; ${new Date(began).toISOString()}, ${s(Date.now() - began)}${slow.length ? `, the longest: ${slow.map(([what, ms]) => `${what} ${s(ms)}`).join(", ")}` : ""}`);
    // The owner's modes hold when no server runs too: what alerts, and the brief (alta-alerts-0.1).
    await alerts.settled({ alone: true });
    // A model it downloads again is a job of this process: it goes on to its end (the next round waits for it).
    await (await import("./lib/jobs.mjs")).allJobsEnded();
    process.exit(0);
  }
  // The Mac app carries Alta OS: its own copy in ~/alta_system/alta-os, which every Alta OS command runs from.
  if (PACKAGED && !HOSTED) {
    try {
      const a = ensureAltaOs();
      process.env.ALTA_OS_DIR = a.dir;
      console.log(`Alta OS: ${a.dir.replace(HOME, "~")} (${a.state})`);
      // A link of ~/.local/bin or the `engine` of system.toml that still names the app itself: pointed at the copy.
      if (a.state !== "none" && !DEMO) for (const c of repointToCopy({ dir: a.dir })) console.log(`Alta OS: ${c} (was inside the app)`);
      if (a.state !== "none" && !DEMO) {
        const linked = linkCommands({ dir: a.dir });
        if (linked.length) console.log(`Alta OS: ${linked.length} command(s) of the engine linked in ~/.local/bin: ${linked.join(", ")}`);
        // The files of a module are those of the version installed, until its own update installs the one the app carries.
        const laid = (await import("./lib/module-files.mjs")).layInstalled();
        if (laid.length) console.log(`Alta OS: ${laid.join(", ")}: the files of the version installed, not the app's`);
      }
    } catch (e) { console.error(`Alta OS could not be copied: ${e.message}`); }
  }
}
function listening() {
  // The logins of each account the runtime holds, read once now: the page shows them without waiting for a guard round.
  if (!DEMO) void import("./system/document.mjs").then(m => m.readAccountsAtStart()).catch(() => {});
  // `--port 0`: the system picked a free port; Host checks and the link use the real one.
  const port = /** @type {import("node:net").AddressInfo} */ (server.address()).port;
  setListenPort(port);
  const link = HOSTED ? PUBLIC_ORIGIN : `http://127.0.0.1:${port}/?t=${TOKEN}`;
  // The Mac app started this server as its child: it gets the address over IPC, and the link (with its token) is not
  // printed, so no log keeps it.
  const proc = /** @type {NodeJS.Process & { parentPort?: { postMessage(m: any): void } }} */ (process);   // parentPort: Electron's utility process
  const ipc = proc.send ? m => proc.send(m) : proc.parentPort ? m => proc.parentPort.postMessage(m) : null;
  if (ipc) ipc({ type: "server-ready", port, url: link });
  // The app is told when macOS's password dialog of a background install opens or closes, to step aside (sysdialog).
  if (ipc && !HOSTED) setShell(ipc);
  // And while the first setup goes on, to say so before it quits (charts/going.mjs).
  if (ipc && !HOSTED && !DEMO) tellShell(ipc);
  // The Mac app's updates (lib/updater.mjs): checked now and then; the app quits for the swap when asked over IPC.
  startUpdates(ipc && !HOSTED ? ipc : null);
  // The installed charts' updates (routes/charts.mjs): only when this server may install, never for the demo.
  if (CAPS.install && !DEMO) void import("./routes/charts.mjs").then(m => m.startChartUpdates());
  // `alta install` finds this server through a 0600 file (lib/handshake.mjs); never for a hosted machine or a test.
  // Another live server's file (the Mac app's, while a development server runs from a checkout) is left as it is, with
  // words that say so. A test asks a sandboxed server for the file in its temporary home (ALTA_SANDBOX_HANDSHAKE=1).
  if (!HOSTED && (process.env.ALTA_SANDBOX !== "1" || process.env.ALTA_SANDBOX_HANDSHAKE === "1")) {
    writeHandshake(HOME, { port, token: TOKEN }).then(r => { if (!r.written) console.error(`${r.words.en}\n${r.words.fr}`); })
      .catch(e => console.error(`alta cannot find this server: ${e.message}`));
  }
  console.log(`Alta server on 127.0.0.1:${port} · ${DEMO ? "showing the demo machine" : `your system map: ${MAP.replace(HOME, "~")}`}${!DEMO && !existsSync(MAP) ? " (not there yet: the demo machine is shown)" : ""}`);
  if (!ipc) console.log(`Open: ${link}${HOSTED ? ` (hosted, on ${BIND}:${port}, behind the gateway)` : ""}`);
  // The checks of the game are read once now, behind: Setup and a chart's install open on results already read.
  // Never in the test sandbox, whose tests count the programs they see run.
  void findControlUi().then(() => { if (!DEMO && process.env.ALTA_SANDBOX !== "1") void warm(); });
  // The runs of flows a stopped server left on the local engine go on (never in demo).
  resumeFlows();
  // The owner's queue of decisions (alta-decisions-0.1): built now, then when a source moves and every minute; the
  // digest leaves through the owner's alert channel when the budget allows it (never in demo, never in the sandbox).
  // The profile blocks that wait for the owner are items of the queue (the knowledge store gives them); the owner's
  // gesture on a block, through the profile's route or `alta knowledge confirm`, closes its item at the next build.
  if (!DEMO) {
    onBlockChange(e => { noteBlockAnswer(e); queueSoon(); });
    startDecisions({ changed: decisionsChanged, answer: answerStep, send: alertSender("decisions"), blocks: () => waitingBlockSources(), tz: () => ownerZone() ?? Intl.DateTimeFormat().resolvedOptions().timeZone, lang: ownerLang });
  }
  // What the runtime does on its own becomes events, and it holds the owner's caps between agents (alta-runtime §3.7).
  if (!DEMO) void import("./runtimes/listen.mjs").then(async m => {
    const l = await m.machineListener();
    await l.listen();
    setInterval(() => void l.listen(), m.EVERY_MS).unref();
  }).catch(e => console.error(`the runtime is not listened to: ${e.message}`));
  // What the owner's mode does of the agents' messages (alta-alerts-0.1): what must alert rings, the rest waits for the brief.
  if (!DEMO) void import("./alerts/alerts.mjs").then(async m => {
    const a = await m.machineAlerts();
    await a.round();
    setInterval(() => void a.round(), m.EVERY_MS).unref();
  }).catch(e => console.error(`the owner's alert modes are not held: ${e.message}`));
  // A chart that became Ready opens the conversation that personalises it (with --allow-ask).
  if (!DEMO && CAPS.ask) void import("./charts/personalize.mjs").then(p => p.startPersonalize()).catch(e => console.error(`the charts are not personalised: ${e.message}`));
  // The threads between agents that were waiting go on (with --allow-ask); a closed one older than 90 days is archived.
  // A thread done adds its result to the knowledge of its space (never in demo: the demo writes nothing).
  if (!DEMO) {
    setDocumentWriter(writeThreadResult);
    threads.resume();
    // The documents a stopped server had not yet sent to a space's search by meaning are sent now.
    resumeMeaning(listSpaces().map(s => s.id));
    // What was removed from a space's knowledge more than 30 days ago goes, now and once a day.
    const purge = () => { for (const s of listSpaces()) { try { purgeRemoved(openSpace(s.id)); } catch (e) { console.error(`the removed documents of the space ${s.id} were not cleaned: ${e.message}`); } } };
    purge();
    setInterval(() => { threads.sweep(); purge(); }, 24 * 3600 * 1000).unref();
  }
  console.log(CAPS.ask ? "This server may send words typed in its pages to the agents (--allow-ask)." : "This server sends nothing to the agents (start it with --allow-ask to allow it).");
  const others = Object.entries(CAPS).filter(([k, v]) => v && k !== "ask").map(([k]) => k);
  if (others.length) console.log(`Also allowed: ${others.join(", ")} (mode ${MODE})`);
  // --open-at '#app/alta.world': where the opened page starts (a hash of Alta OS's page).
  const at = opt("--open-at", "");
  if (flag("--open")) spawn("open", [/^#[A-Za-z0-9/._-]{1,120}$/.test(at) ? link + at : link], { stdio: "ignore", detached: true }).unref();
}
// `--port kept` (the Mac app, play.sh; never hosted): the port this machine keeps (lib/port.mjs), so the address of Alta's
// tools each agent's runtime holds stays valid. Taken: the server stops and says so (to the app over IPC too).
if (main && !GUARD) {
  // What is already on this machine (a Postgres), read before the first page asks: lib/found.mjs. Three seconds at most.
  await Promise.race([refreshFound(), new Promise(go => setTimeout(go, 3000))]);
  if (PORT_KEPT && !HOSTED) {
    listenKept(server, BIND, HOME, { write: !DEMO }).then(listening, e => {
      console.error(`Alta server not started: ${e.message}`);
      const words = e.words ?? { en: e.message, fr: e.message };
      if (process.send) process.send({ type: "server-error", text: words }, () => process.exit(1));
      else process.exit(1);
    });
  } else server.listen(PORT, BIND, listening);
}
