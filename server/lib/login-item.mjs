// Alta OS among the apps macOS opens at login. Only the Mac app can say it and change it, for itself alone (macOS's
// own service, no administrator's password): the server asks it over IPC (desktop/shell/main.cjs). macOS shows a
// notification when it changes, and the person can take it out in System Settings › General › Login Items.
//
//   on | off    opened at login, or not
//   refused     asked for, and turned off by the person in System Settings: only they can turn it on again
//   absent      this server was not started by the built app (a checkout, a browser)
//   unknown     the app did not answer

import { HOSTED } from "./mode.mjs";

const STATES = ["on", "off", "refused", "absent"];
const asked = new Map();
let listening = false, seq = 0;

/** @param {boolean} [set] changes it first; absent: reads only */
export function loginItem(set) {
  if (HOSTED || typeof process.send !== "function") return Promise.resolve("absent");
  if (!listening) {
    listening = true;
    process.on("message", (/** @type {any} */ m) => {
      if (m?.type !== "login-item" || !asked.has(m.ask)) return;
      asked.get(m.ask)(STATES.includes(m.state) ? m.state : "unknown");
    });
  }
  const ask = ++seq;
  return new Promise(done => {
    const end = state => { clearTimeout(t); asked.delete(ask); done(state); };
    const t = setTimeout(() => end("unknown"), 4000);
    asked.set(ask, end);
    process.send({ type: "login-item", ask, ...(typeof set === "boolean" ? { set } : {}) }, e => { if (e) end("unknown"); });
  });
}
