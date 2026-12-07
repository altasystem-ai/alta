// The game's heart: poll the server, add the quests of the sources, evaluate the quests (core/quests), write the
// history, celebrate what changed, redraw the HUD.

import { layout as computeLayout } from "../../core/layout/layout";
import { evaluate, record, upgradeGame, type Context, type Game } from "../../core/quests/standard";
import { normalize } from "../../core/worldmodel/normalize";
import { guideProofs } from "../../core/onboarding/onboarding";
import demoMap from "../../content/demo/system-map.demo.json";
import { fetchGame, fetchWorld } from "./api";
import { shownHost } from "./host";
import { S } from "./state";
import { L, T, levelWord } from "./i18n";
import { toast } from "./dom";
import { bus } from "./bus";
import { sourceBranches } from "./registry";
import { persist } from "./save";
import { withRedo } from "../quests/redo";
import * as fx from "../fx";
import { guide, guideOn, played } from "../guide/guide";
import { playCutscene } from "../guide/cutscene";
import { renderHud } from "../hud/topbar";
import { rerenderPanel } from "../ui/panel";
import { rerenderWindow } from "../ui/window";

/** The context of one evaluation: the game with the branches of the quest sources, the clock, the world, the host. */
export function context(proofs: Record<string, string> = S.proven): Context {
  const now = Date.now();
  const generated = S.world ? sourceBranches({ world: S.world, save: S.save, now, server: S.sources }) : [];
  S.game = generated.length ? { ...S.baseGame, branches: [...S.baseGame.branches, ...generated] } : S.baseGame;
  return {
    game: S.game, os: S.os, checks: withRedo(S.checks, S.game, S.save), provenQuests: proofs, save: S.save, now, world: S.world, host: S.host,
    missions: S.missions, ...(S.installed ? { items: S.installed } : {}),
  };
}

export function recompute(celebrate = true) {
  const before = S.ev, save = S.save;
  const proofs = { ...S.proven };
  const g = guide();
  if (guideOn()) {
    // The guide plays the prologue: quests of beats not reached yet wait, so their completion is seen.
    const list = played(), idx = list.findIndex(b => b.id === save.onb?.at);
    list.forEach((b, i) => { if (b.quest && (i > idx || (i === idx && !b.auto))) delete proofs[b.quest]; });
  }
  // The guide's own proofs, for the beats this host plays: "this app is open" on a Mac, "you are in your world" hosted.
  if (save.onb) for (const uid of guideProofs(g, save.onb.at, !!save.onb.done, S.host)) {
    proofs[uid] ??= T(g.beats.find(b => b.quest === uid && b.auto === "hosted") ? "onb.hosted" : "onb.appOpen");
  }
  const ctx = context(proofs);
  let ev = evaluate(ctx);
  // The history: daily, instant, repair… and, since lot Q1, the campaign quests done (their xp is frozen, and a quest
  // whose proof falls back shows "to redo"). Not while the guide plays: it withholds proofs on purpose.
  const r = record(ctx, ev, { campaign: !guideOn() });
  if (r.gained.length || JSON.stringify(r.save.incidents ?? {}) !== JSON.stringify(save.incidents ?? {}) || JSON.stringify(r.save.ticked ?? {}) !== JSON.stringify(save.ticked ?? {})) {
    Object.assign(S.save, r.save);
    persist();
    ev = evaluate({ ...ctx, save: S.save });
  }
  S.ev = ev;
  if (celebrate && before) {
    for (const v of ev.views) {
      const old = before.views.find(x => x.quest.uid === v.quest.uid);
      if (old && old.status !== "done" && v.status === "done") {
        // The banner says the quest's reward, the number its chip shows (the last step's own xp is not added to it).
        // A quest done once and finished again (a choice changed, a proof that fell back) earns nothing more: its
        // banner says it is done again, without xp, and its closing scene is not played a second time.
        const again = !!old.reopened;
        fx.questDone(T(again ? "onb.questDoneAgain" : "onb.questDone"), L(v.quest.title), again ? "" : `+${v.quest.reward.xp} XP`);
        bus.emit("quest:done", { view: v, xp: v.xp - old.xp });
        const cut = guide().cutscenes?.[v.quest.uid];
        if (cut && !guideOn() && !again) fx.queue(() => playCutscene(cut));
      }
      if (old && !old.reopened && v.reopened) bus.emit("quest:reopened", { view: v });
    }
    if (ev.level > before.level) { fx.levelUp(`${levelWord()} ${ev.level}`, ev.level); bus.emit("level:up", { level: ev.level }); }
    else if (ev.xp > before.xp && !ev.views.some((v, i) => v.status === "done" && before.views[i]?.status !== "done")) toast(T("ui.xpGain", { xp: ev.xp - before.xp }));
  }
  renderHud();
  bus.emit("state");
}

export const questOf = (uid: string) => S.ev.views.find(v => v.quest.uid === uid);
export const giverQuests = (role: string) => S.ev.views.filter(v => v.quest.giver === role && v.quest.steps.length && !(v.status === "unavailable" && v.unavailable?.reason === "host"));
export function markFor(role: string): "!" | "?" | null {
  const qs = giverQuests(role);
  if (qs.some(v => v.status === "open")) return "!";
  if (qs.some(v => v.status === "active")) return "?";
  return null;
}

function readGame(g: unknown): Game {
  try { return upgradeGame(g); } catch (e) { console.warn("game refused:", e); return S.baseGame; }
}

/** Each poll's turn: an answer that comes after a later poll's (it may have read the machine before a write) is dropped. */
let pollTurn = 0, pollShown = 0;
export async function poll(force = false, fresh = false) {
  const turn = ++pollTurn;
  const [w, gm] = await Promise.all([fetchWorld(), fetchGame(fresh)]);
  if (turn < pollShown) return;
  pollShown = turn;
  // The server stopped answering after it did: the guide says so, its controls stay.
  S.offline = !gm && !!S.gameKey;
  const map = w ? w.map : demoMap;
  const key = JSON.stringify(map);
  let changed = false;
  if (key !== S.mapKey) { S.mapKey = key; S.world = normalize(map as any, { demo: w ? w.demo : true }); S.lay = computeLayout(S.world); changed = true; bus.emit("world"); }
  if (gm) {
    const gk = JSON.stringify([gm.checks, gm.proven, gm.game?.branches?.length, gm.game?.branches?.map((b: any) => b.quests?.length), gm.identity, gm.mind, gm.allowAsk, gm.caps, gm.sources, gm.installed]);
    if (gk !== S.gameKey || force) {
      S.gameKey = gk; S.baseGame = readGame(gm.game); S.checks = gm.checks; S.proven = gm.proven; S.identity = gm.identity?.name ?? null; S.mindModel = gm.mind?.model ?? null;
      S.allowAsk = !!gm.allowAsk; S.controlUi = gm.controlUi ?? null; S.controlUiEmbed = !!gm.controlUiEmbed; S.os = gm.os ?? S.os; S.gameSource = gm.gameSource;
      S.caps = gm.caps ?? S.caps; S.sources = gm.sources ?? {};
      if (gm.installed && Object.keys(gm.installed).length) S.installed = gm.installed;
      changed = true;
    }
  }
  // ?host= and ?axis= only on the demo state (or without a server): the demo and the tests play every mode.
  const shown = shownHost(location.search, !w || !!w.demo, gm ? gm.host : S.host);
  if (JSON.stringify(shown) !== JSON.stringify(S.host)) { S.host = shown; changed = true; }
  if (changed || !S.ev) { recompute(!!S.ev); rerenderPanel(); if (!force) rerenderWindow(); }
}
