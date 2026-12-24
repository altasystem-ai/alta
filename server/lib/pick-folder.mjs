// A folder of the computer, picked in the Mac app's own window (desktop/shell/main.cjs), for a page that asks for one:
// a page cannot learn the path of a folder by itself. The app answers over IPC with a path, or null when nothing was
// picked. Without the app (a browser, a hosted machine) the page takes the path as text.

import { HOSTED } from "./mode.mjs";

const asked = new Map();
let listening = false, seq = 0;
export const canPick = () => !HOSTED && typeof process.send === "function";

export function pickFolder() {
  if (!canPick()) throw Object.assign(new Error("no window"), { status: 409, body: { error: "no window of the app", reason: "NoWindow" } });
  if (!listening) {
    listening = true;
    process.on("message", (/** @type {any} */ m) => {
      if (m?.type !== "folder-picked" || !asked.has(m.ask)) return;
      asked.get(m.ask)(typeof m.path === "string" ? m.path : null);
      asked.delete(m.ask);
    });
  }
  const ask = ++seq;
  return new Promise(done => { asked.set(ask, done); process.send({ type: "pick-folder", ask }); });
}
