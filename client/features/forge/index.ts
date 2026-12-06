// Feature "forge" (lot W, the world creator): loads the forged worlds that are active (universe packs from
// /api/universes, drawn by the parametric renderer) into the switcher at boot, and adds the page "Create a world"
// (a tab of the big window, key F): describe, agree to send, preview, activate, archive. Creating needs the server's
// `forge` capability (--allow-forge); the worlds already made can be previewed, activated and archived without it.
//
// For tests: window.__forge { list, shown, universes() }.

import { registerUniverse, registerWindowTab, type App, type Feature } from "../../app/registry";
import { universes as switcher } from "../../app/state";
import { applyUniverse } from "../../hud/switch";
import { F, renderPage, resetForm, type ForgeInfo } from "./page";
import { currentAxis, universeOf, type PackFull } from "./worlds";
import "./forge.css";

const built = new Map<string, ReturnType<typeof universeOf>>();

function asUniverse(app: App, p: PackFull) {
  const key = `${p.id}@${p.at}`;
  if (!built.has(key)) built.set(key, universeOf(p, currentAxis(app.S.host)));
  return built.get(key) ?? null;
}

async function refresh(app: App) {
  try { F.list = (await app.api.call("/api/universes")).packs ?? []; } catch { F.list = []; }
}

/** Puts a world in the switcher (or takes it out) while the game runs. */
function join(u: NonNullable<ReturnType<typeof universeOf>>) {
  const i = switcher.findIndex(x => x.manifest.id === u.manifest.id);
  if (i >= 0) switcher[i] = u; else switcher.push(u);
}
function leave(app: App, id: string) {
  const i = switcher.findIndex(x => x.manifest.id === id);
  if (i < 0) return;
  const [gone] = switcher.splice(i, 1);
  if (app.S.U === gone && switcher.length) applyUniverse(switcher[0], true);
}

export const feature: Feature = {
  id: "forge",
  async init(app) {
    // The active worlds, before the first frame: the switcher and the saved choice see them.
    try {
      const r = await app.api.call("/api/universes");
      F.list = r.packs ?? [];
      for (const p of (r.active ?? []) as PackFull[]) {
        const u = asUniverse(app, p);
        if (u) registerUniverse(u);
        else console.warn(`forged world ${p.id}: the contract does not hold`);
      }
    } catch { /* no server (vite dev, static copy): no forged world */ }

    const rerender = () => app.ui.refresh();
    const actions = {
      universeOf: (p: PackFull) => asUniverse(app, p),
      async create() {
        if (F.busy || !F.consent) return;
        F.busy = true; F.problems = []; rerender();
        try {
          // Plain fetch (same headers as app.api.call): a refused world comes back with the check's problems.
          const r = await fetch("/api/forge", {
            method: "POST", headers: { "X-World-Token": sessionStorage.getItem("world.token") ?? "", "Content-Type": "application/json" },
            body: JSON.stringify({ description: F.description, axes: [...F.axes], consent: true }),
          });
          const p = await r.json().catch(() => ({}));
          if (!r.ok) { F.problems = [p.error ?? `${r.status}`, ...(Array.isArray(p.problems) ? p.problems : [])]; return; }
          F.shown = p as PackFull; resetForm();
          app.ui.toast(app.T("forge.created", { name: p.name }));
        } catch (e: any) {
          F.problems = [String(e?.message ?? e)];
        } finally { F.busy = false; await refresh(app); rerender(); }
      },
      async preview(id: string) {
        try { F.shown = await app.api.call(`/api/universes/${encodeURIComponent(id)}`); F.problems = F.shown && !F.shown.ok ? F.shown.problems : []; }
        catch (e: any) { app.ui.toast(String(e?.message ?? e)); }
        rerender();
      },
      async activate(id: string) {
        try {
          const p = await app.api.call(`/api/universes/${encodeURIComponent(id)}/activate`, { method: "POST", body: "{}" }) as PackFull;
          const u = asUniverse(app, p);
          if (!u) throw new Error("the contract does not hold");
          join(u);
          F.shown = p;
          await refresh(app);
          document.getElementById("winClose")?.click();
          applyUniverse(u, true);
          app.ui.toast(app.T("forge.activated", { name: p.name }));
        } catch (e: any) { app.ui.toast(String(e?.message ?? e)); await refresh(app); rerender(); }
      },
      async archive(id: string) {
        try {
          const p = await app.api.call(`/api/universes/${encodeURIComponent(id)}/archive`, { method: "POST", body: "{}" }) as PackFull;
          leave(app, id);
          if (F.shown?.id === id) F.shown = p;
          app.ui.toast(app.T("forge.archived", { name: p.name }));
        } catch (e: any) { app.ui.toast(String(e?.message ?? e)); }
        await refresh(app); rerender();
      },
    };

    registerWindowTab({
      id: "forge", order: 700, key: "f", icon: "✦", slot: false, label: () => app.T("forge.tab"),
      render: body => {
        // The forge's mode (offline or Claude, key set or not) once the capability is known.
        if (app.S.caps?.forge && !F.info) app.api.call("/api/forge").then((i: ForgeInfo) => { F.info = i; rerender(); }).catch(() => {});
        renderPage(app, body, actions);
      },
    });

    (window as any).__forge = { get list() { return F.list; }, get shown() { return F.shown; }, universes: () => switcher.map(u => u.manifest.id) };
  },
};
