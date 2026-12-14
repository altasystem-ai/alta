// Feature "market": the catalogue window (a tab of the big window, key H). It reads GET /api/market (the charts the
// repositories added on this machine offer, read from their cached lists) and GET /api/market/chart; nothing is
// downloaded from the game: a chart that is not on this machine shows the `alta pull` command to copy. "Install" asks
// for the install quest of a pulled chart (POST /api/charts/install, capability install), then opens that quest: every
// change on the machine is then a step with its plan card and the player's yes.
//
// For tests: window.__market { M }.

import { registerWindowTab, type App, type Feature } from "../../app/registry";
import { poll } from "../../app/engine";
import { renderPage, listBody, type PageActions } from "./page";
import { M, install, loadDetail, loadList } from "./store";
import { planUid } from "../../../core/charts/plan-uid";
import "./market.css";

let lastBody: HTMLElement | null = null;
let typing: ReturnType<typeof setTimeout> | undefined;

/** Draws the page again in place (only while the window shows it). */
function redraw(app: App, a: PageActions) {
  if (!lastBody?.isConnected || app.S.win?.tab !== "market") return;
  lastBody.replaceChildren();
  renderPage(app, lastBody, a);
}
/** Draws the results alone: the search field keeps its focus and its caret. */
function redrawList(app: App, a: PageActions) {
  const old = lastBody?.querySelector(".mktResults");
  if (!old) return redraw(app, a);
  old.replaceWith(listBody(app, a));
}

/** The install quest of a chart the market installs: in `default` (core/charts/plan-uid.ts); the server's answer names it first. */
const questUid = (id: string) => planUid(id);

export const feature: Feature = {
  id: "market",
  init(app) {
    const a: PageActions = {
      search() {
        clearTimeout(typing);
        typing = setTimeout(async () => { if (await loadList(app)) redrawList(app, a); }, 220);
      },
      async filter() { if (await loadList(app)) redrawList(app, a); },
      async open(repo, id) {
        M.focusKey = "back";
        const p = loadDetail(app, repo, id);
        redraw(app, a);
        await p; redraw(app, a);
      },
      back() { M.shown = null; M.focusKey = ""; redraw(app, a); },
      async reload() {
        const shown = M.shown?.detail;
        await loadList(app);
        if (shown) await loadDetail(app, shown.repo.name, shown.id);
        redraw(app, a);
      },
      async install(id, name) {
        if (M.busy) return;
        M.busy = true; redraw(app, a);
        try {
          const uid = await install(app, id);
          await poll(true);
          app.save.track(uid, true);
          app.ui.toast(app.T("market.started", { name }));
          await loadList(app);
          if (M.shown?.detail) await loadDetail(app, M.shown.detail.repo.name, id);
          a.openQuest(id, uid);
        } catch (e: any) {
          app.ui.toast(app.T("market.error", { error: String(e?.message ?? e) }));
        } finally { M.busy = false; redraw(app, a); }
      },
      openQuest(id: string, uid = questUid(id)) {
        app.S.win = { tab: "quests", uid, branch: uid.split(".")[0], picked: true };
        app.ui.openWindow("quests");
      },
    };

    registerWindowTab({
      id: "market", order: 650, key: "h", icon: "▤", slot: false, label: () => app.T("market.tab"),
      render(body) {
        lastBody = body;
        renderPage(app, body, a);
        if (!M.loaded && !M.loading) loadList(app).then(ok => { if (ok) redraw(app, a); });
      },
    });
    app.bus.on("lang", () => redraw(app, a));
    (window as any).__market = { M };
  },
};
