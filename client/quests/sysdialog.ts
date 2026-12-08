// A window of the system that waits for the player: macOS's password dialog of an install that runs in the
// background (setup.base). The server knows only that it is open (server/lib/sysdialog.mjs, GET /api/runs/waiting),
// never what is typed there. While it is open, a banner on top of everything says so, wherever the player is in the
// game: in the Mac app (which steps aside by itself once) with "Show me that window", which asks the app to step
// aside again; in a browser, where to find the window. It goes when the dialog closes.
//
// Asked every 2 s, only when the server may run setup actions (S.caps.setup).

import { call } from "../app/api";
import { button, el } from "../app/dom";
import { T } from "../app/i18n";
import { S } from "../app/state";

interface Waiting { waiting: { what: string; executor?: string; since?: string } | null; app?: boolean }

let box: HTMLElement | null = null;
let shownKey = "";

function draw(w: Waiting) {
  const key = w.waiting ? `${w.waiting.what}:${w.app ? 1 : 0}:${S.lang}` : "";
  if (key === shownKey) return;
  shownKey = key;
  box?.remove();
  box = null;
  if (!w.waiting) return;
  box = el("div", "sysWait");
  box.id = "sysWait";
  box.setAttribute("role", "alert");
  box.append(el("span", "pcGlyph wait"));
  const text = el("div", "sysWaitText");
  text.append(el("p", "", T("run.sysPassword")));
  if (!w.app) text.append(el("p", "help", T("run.sysPasswordFind")));
  box.append(text);
  if (w.app) box.append(button(T("run.sysShow"), "btn primary sysWaitShow", async b => {
    b.disabled = true;
    try { await call("/api/runs/waiting/show", { method: "POST", body: "{}" }); } catch { /* the next look says if it is still open */ }
    b.disabled = false;
  }));
  document.body.append(box);
}

/** Looks once: draws or removes the banner. */
export async function lookSystemDialog(): Promise<void> {
  if (!S.caps?.setup) { draw({ waiting: null }); return; }
  try { draw(await call("/api/runs/waiting") as Waiting); } catch { /* an older server, or offline: nothing shown */ }
}

let started = false;
export function startSystemDialogWatch(everyMs = 2000): void {
  if (started) return;
  started = true;
  lookSystemDialog();
  setInterval(lookSystemDialog, everyMs);
}
