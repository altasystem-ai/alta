// Persistence of the game save: debounced, and flushed when the page goes away. Small writers of the save shared
// by the core and the features (app/app.ts builds the SaveApi from them).

import { storeSave } from "./api";
import { S } from "./state";
import { bus } from "./bus";

let saveTimer = 0;
export function persist() { clearTimeout(saveTimer); saveTimer = window.setTimeout(() => { saveTimer = 0; storeSave(S.save); }, 250); bus.emit("save"); }
// A save still waiting when the page goes away (reload, tab closed) is sent at once.
addEventListener("pagehide", () => { if (saveTimer) { clearTimeout(saveTimer); saveTimer = 0; storeSave(S.save); } });

export function tick(key: string, on: boolean) { S.save.ticked ??= {}; if (on) S.save.ticked[key] = true; else delete S.save.ticked[key]; persist(); }
export function answer(key: string, value: string) { S.save.answers ??= {}; S.save.answers[key] = value; persist(); }
export function track(uid: string, on: boolean) {
  S.save.tracked = on ? [uid, ...(S.save.tracked ?? []).filter(x => x !== uid)].slice(0, 5) : (S.save.tracked ?? []).filter(x => x !== uid);
  persist();
}
/** A scene or trailer already seen ("trailer:<universe>", "intro:<uid>"): it never plays again by itself. */
export function markSeen(key: string) { S.save.seen ??= {}; S.save.seen[key] = true; persist(); }
export const seen = (key: string) => !!S.save.seen?.[key];
