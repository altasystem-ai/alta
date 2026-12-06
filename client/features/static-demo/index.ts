// Feature "static-demo" (lot DM, PLAN-V4 §6.3): the game with no server, for the online demo without sign-up (axis 4)
// and the secondary button of axis 6. Built by scripts/demo-build.mjs (vite mode "static-demo"); in any other build
// this feature does nothing and its code is left out (the mode is a constant at build time).
//
// In the static demo: the calls to /api/* are answered in the page (shim.ts) from the demo's own files, the save stays
// in this browser, every write is refused, and the server's capabilities are all off, so no write button is active.
// A badge says so. `window.__staticDemo` holds what the shim answered (read by tests/e2e/static-demo.spec.ts and the
// capture script).

import type { Feature } from "../../app/registry";
import { install, type Journal } from "./shim";
import "./static-demo.css";

/** True only in the build of scripts/demo-build.mjs. */
export const STATIC_DEMO = import.meta.env.MODE === "static-demo";

let journal: Journal | null = null;
// Installed when the module loads, before the client's first call (main.ts boot() reads the save first).
if (STATIC_DEMO && typeof window !== "undefined") {
  journal = install(window, document.baseURI);
  (window as any).__staticDemo = journal;
}

export const feature: Feature = {
  id: "static-demo",
  init(app) {
    if (!STATIC_DEMO) return;
    document.documentElement.classList.add("static-demo");
    const badge = app.ui.el("div", "", "");
    badge.id = "staticDemo";
    badge.setAttribute("role", "note");
    const draw = () => {
      const title = app.T("staticDemo.badge"), gloss = app.T("staticDemo.gloss");
      if (badge.dataset.lang === app.S.lang + app.S.U?.manifest?.id) return;
      badge.dataset.lang = app.S.lang + app.S.U?.manifest?.id;
      badge.replaceChildren(app.ui.el("b", "", title), app.ui.el("small", "", gloss));
      badge.title = gloss;
    };
    draw();
    document.body.append(badge);
    app.bus.on("state", draw);
  },
};
