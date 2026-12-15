// Command-line options of the server: `--name value` and `--flag`.

const args = process.argv.slice(2);
export const opt = (name, dflt) => { const i = args.indexOf(name); return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : dflt; };
export const flag = name => args.includes(name);

// `--port kept` (the Mac app, play.sh): the port this machine's server keeps from one launch to the next (lib/port.mjs);
// PORT is then 0 until the server listens (mode.mjs setListenPort).
export const PORT_KEPT = opt("--port") === "kept";
export const PORT = PORT_KEPT ? 0 : Number(opt("--port", process.env.ALTA_PORT ?? 8790));
export const DEMO = flag("--demo");
// --packaged: started by the Mac app (shell/main.cjs). The server reads only what is inside the app (no quest file named
// on the command line or in the environment), looks for programs in the usual folders first, and tells the app its
// address over IPC instead of printing it.
export const PACKAGED = flag("--packaged");
