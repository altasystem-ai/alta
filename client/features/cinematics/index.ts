// Lot C, cinematics (PLAN-V2 §2.3): the world's trailer at the first entry, a quest's intro the first time its detail
// opens, its end when it completes (its own, else the scene of its type), and the "Replay" menu (a tab of the big
// window, key V) where every scene of the active world plays again. Scenes come from universes/<id>/cinematics.json
// (content/cinematics.json for a world without one); the one player is ./player.ts, lent the live world by
// client/guide/cutscene.ts through ./hooks.ts. A scene already seen never plays again by itself.

import type { Cutscene } from "../../../core/cinematics/cinematics";
import type { QuestView } from "../../../core/quests/standard";
import neutralGuide from "../../../content/onboarding.json";
import { registerBootStep, registerQuestDecorator, registerWindowTab, type App, type Feature } from "../../app/registry";
import { asCinematics, entries, introKey, introOf, outroFor, outroKey, sceneLength, scenesAllowed, shouldAutoPlay, trailerAllowed, trailerKey, type Entry } from "./catalog";
import { gameHooks } from "./hooks";

export const feature: Feature = {
  id: "cinematics",
  init(app: App) {
    gameHooks.app = app;
    const query = () => new URLSearchParams(location.search);
    const cin = () => asCinematics(app.S.U.cinematics);
    const worldId = (): string => app.S.U.manifest.id;
    const legacy = (): Record<string, unknown> => ((app.S.U.onboarding ?? neutralGuide) as { cutscenes?: Record<string, unknown> }).cutscenes ?? {};
    const guiding = () => gameHooks.guiding?.() ?? false;
    const play = async (id: string, scene: Cutscene, backdrop: "own" | "world") => { await gameHooks.play?.(scene, { backdrop, id }); };
    const typeOf = (v: QuestView) => v.type ?? v.quest.type ?? "campaign";
    let booted = false;

    /** The trailer of the active world, once (or again from the menu). */
    async function trailer() {
      const c = cin(), key = trailerKey(worldId());
      if (!c?.trailer || !c.scenes[c.trailer] || app.save.seen(key) || !trailerAllowed(query())) return;
      app.save.markSeen(key);
      await play(c.trailer, c.scenes[c.trailer], "own");
    }
    // A step proven by `seen { key: "trailer" }` (or by an intro key): its "Watch" button plays the scene, seen or not.
    app.bus.on("scene:play", async ({ key, done }) => {
      const c = cin();
      try {
        if (key === "trailer" && c?.trailer && c.scenes[c.trailer]) { app.save.markSeen(trailerKey(worldId())); await play(c.trailer, c.scenes[c.trailer], "own"); }
        else if (key.startsWith("intro:")) { const i = introOf(key.slice(6), c); app.save.markSeen(key); if (i) await play(i.id, i.scene, "world"); }
        else app.save.markSeen(key === "trailer" ? trailerKey(worldId()) : key);
      } finally { done?.(); }
    });
    // First entry: the trailer plays before the guide and the intro.
    registerBootStep(10, async () => { try { await trailer(); } finally { booted = true; } });
    // Entering another world for the first time plays its trailer (not while the guide plays).
    app.bus.on("universe", () => { if (booted && !guiding()) void gameHooks.queue?.(trailer); });

    // A quest completes: its end plays after the celebration. Ends written in the guide's 0.1 cutscenes are played by
    // the guide and the engine (client/guide/cutscene.ts swaps in this file's end), so they are left to them.
    app.bus.on("quest:done", ({ view }) => {
      const uid = view.quest.uid;
      if (legacy()[uid] || !scenesAllowed(query())) return;
      const o = outroFor(uid, typeOf(view), cin()), key = outroKey(uid);
      if (!o || !shouldAutoPlay(key, app.save.seen, guiding())) return;
      app.save.markSeen(key);
      void gameHooks.queue?.(() => play(o.id, o.scene, "world"));
    });

    // A quest's detail: its scenes can be played from there, and its intro plays the first time it opens.
    registerQuestDecorator((v, where, node) => {
      if (where !== "detail") return;
      const c = cin(), uid = v.quest.uid, intro = introOf(uid, c), end = outroFor(uid, typeOf(v), c);
      const row = app.ui.el("div", "cineDetail");
      if (intro) row.append(app.ui.button(`▶ ${app.T("cine.intro")}`, "btn small cineIntro", () => { app.save.markSeen(introKey(uid)); void play(intro.id, intro.scene, "world"); }));
      if (end && (v.status === "done" || app.save.seen(outroKey(uid)))) row.append(app.ui.button(`▶ ${app.T("cine.outro")}`, "btn small cineOutro", () => void play(end.id, end.scene, "world")));
      if (row.childNodes.length) node.append(row);
      if (intro && (v.status === "open" || v.status === "active") && scenesAllowed(query()) && shouldAutoPlay(introKey(uid), app.save.seen, guiding())) {
        app.save.markSeen(introKey(uid));
        void play(intro.id, intro.scene, "world");
      }
    });

    // The replay menu.
    registerWindowTab({
      id: "cinematics", order: 60, key: "v", icon: "▶", label: () => app.T("cine.tab"),
      render(body) {
        const c = cin(), list = entries(c, worldId());
        const box = app.ui.el("div", "cineMenu");
        box.append(app.ui.el("h2", "", app.T("cine.title")), app.ui.el("p", "gloss", app.T("cine.gloss")));
        if (!c || !list.length) { box.append(app.ui.el("p", "gloss", app.T("cine.none"))); body.append(box); return; }
        const title = (e: Entry) => {
          if (e.kind === "trailer") return app.T("cine.trailer");
          if (e.kind === "type") return app.T("cine.typeOf", { type: app.T(`cine.type.${e.type}`) });
          const v = app.S.ev?.views.find((x: QuestView) => x.quest.uid === e.uid);
          return `${app.L(v?.quest.title) || e.uid} · ${app.T(e.kind === "intro" ? "cine.intro" : "cine.outro")}`;
        };
        const groups: [string, Entry[]][] = [
          ["cine.world", list.filter(e => e.kind === "trailer")],
          ["cine.quests", list.filter(e => e.kind === "intro" || e.kind === "outro")],
          ["cine.types", list.filter(e => e.kind === "type")],
        ];
        for (const [head, items] of groups) {
          if (!items.length) continue;
          const sec = app.ui.el("section");
          sec.append(app.ui.el("h3", "", app.T(head)));
          for (const e of items) {
            const scene = c.scenes[e.scene], r = app.ui.el("div", "cineRow");
            r.dataset.key = e.key;
            const what = app.ui.el("div", "what");
            what.append(app.ui.el("b", "", title(e)), app.ui.el("small", "", `${app.L(scene.title)} · ${app.T("cine.length", { s: Math.round(sceneLength(scene)) || scene.recap.length * 3 })}`));
            r.append(what);
            if (!app.save.seen(e.key)) r.append(app.ui.el("span", "new", app.T("cine.new")));
            r.append(app.ui.button(`▶ ${app.T("cine.play")}`, "btn small primary", async () => {
              app.save.markSeen(e.key);
              await play(e.scene, scene, e.kind === "trailer" ? "own" : "world");
              app.ui.refresh();
            }));
            sec.append(r);
          }
          box.append(sec);
        }
        body.append(box);
      },
      badge: () => null,
    });
  },
};
