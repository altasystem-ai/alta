// The standalone scene player (PLAN-V4 §6): the same player as the game (../player.ts), without the game, for the
// site's waiting room, a preview, or a world being made. It plays the scenes files of the worlds found under
// universes/ (and the neutral one), a same-origin file named by ?src=, or a file dropped on the page. It makes no
// network call beyond that same-origin file. When embedded in a frame, it tells its parent how a scene ended
// (postMessage {type: "scene-end" | "scene-skip", scene}, same origin only).

import { checkCinematics, type Cinematics } from "../../../../core/cinematics/cinematics";
import type { Text } from "../../../../core/quests/standard";
import type { Palette } from "../backdrop";
import { asCinematics, speedOf } from "../catalog";
import { playScene, type StageHost } from "../player";
import enCopy from "../../../../content/copy/en.json";
import frCopy from "../../../../content/copy/fr.json";
import neutral from "../../../../content/cinematics.json";
import "../../../styles/cutscene.css";
import "./standalone.css";

type Lang = "en" | "fr";
interface World { id: string; name: string; palette: Partial<Palette> & Record<string, string>; roles: Record<string, string>; fonts?: { display?: string; body?: string }; cin: Cinematics }

const manifests = import.meta.glob("../../../../universes/*/universe.json", { eager: true, import: "default" }) as Record<string, any>;
const palettes = import.meta.glob("../../../../universes/*/palette.json", { eager: true, import: "default" }) as Record<string, any>;
const vocabs = import.meta.glob("../../../../universes/*/vocabulary.json", { eager: true, import: "default" }) as Record<string, any>;
const files = import.meta.glob("../../../../universes/*/cinematics.json", { eager: true, import: "default" }) as Record<string, unknown>;

const NEUTRAL_ROLES: Record<Lang, Record<string, string>> = {
  en: { daemon: "Daemon", architect: "Architect", operator: "Operator", reviewer: "Reviewer", guardian: "Guardian" },
  fr: { daemon: "Daemon", architect: "Architecte", operator: "Opérateur", reviewer: "Relecteur", guardian: "Gardien" },
};
const ROLE_HEX: Record<string, string> = { daemon: "#f0cf8a", architect: "#7ccf6b", operator: "#ff6a3d", reviewer: "#d9def2", guardian: "#4fb3ff" };
const UI: Record<Lang, Record<string, string>> = {
  en: { title: "Scenes", note: "Plays a world's scenes without the game.", play: "Play", open: "Open a file…", none: "No scene to play." },
  fr: { title: "Scènes", note: "Joue les scènes d'un monde, sans le jeu.", play: "Jouer", open: "Ouvrir un fichier…", none: "Aucune scène à jouer." },
};

const worlds: World[] = Object.keys(manifests).sort().flatMap(p => {
  const dir = p.replace(/universe\.json$/, ""), cin = asCinematics(files[dir + "cinematics.json"]);
  if (!cin) return [];
  const m = manifests[p], roles = Object.fromEntries(Object.entries(vocabs[dir + "vocabulary.json"]?.roles ?? {}).map(([r, v]: [string, any]) => [r, v.label]));
  return [{ id: m.id, name: m.name, palette: palettes[dir + "palette.json"] ?? {}, roles, fonts: m.fonts, cin }];
}).sort((a, b) => (manifests[`../../../../universes/${a.id}/universe.json`]?.order ?? 99) - (manifests[`../../../../universes/${b.id}/universe.json`]?.order ?? 99));
worlds.push({ id: "neutral", name: "Neutral", palette: {}, roles: {}, cin: neutral as unknown as Cinematics });

const q = new URLSearchParams(location.search);
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
let lang: Lang = (q.get("lang") ?? navigator.language).startsWith("fr") ? "fr" : "en";
let current: World = worlds.find(w => w.id === q.get("u")) ?? worlds[0];

const host = (w: World): StageHost => ({
  text: (x: Text) => ((x?.[lang] ?? x?.en ?? "") as string).replace(/\{name\}/g, q.get("name") ?? w.roles.daemon ?? NEUTRAL_ROLES[lang].daemon),
  label: k => ({ ...(enCopy as any), ...(lang === "fr" ? frCopy as any : {}) })[k === "skip" ? "onb.skip" : k === "next" ? "onb.next" : "onb.recap"],
  agent: role => ({ name: role ? w.roles[role] ?? NEUTRAL_ROLES[lang][role] ?? role : "", color: ROLE_HEX[role ?? "daemon"] ?? "#fff" }),
});

function applyLook(w: World) {
  const r = document.documentElement.style;
  for (const [k, v] of Object.entries(w.palette)) r.setProperty(`--${k}`, v);
  if (w.fonts?.display) r.setProperty("--display", w.fonts.display);
  if (w.fonts?.body) r.setProperty("--body", w.fonts.body);
  document.documentElement.lang = lang;
}

function fill() {
  const ui = UI[lang];
  $("pickTitle").textContent = ui.title; $("pickNote").textContent = ui.note; $("play").textContent = `▶ ${ui.play}`; $("openLabel").textContent = ui.open;
  const ws = $<HTMLSelectElement>("world");
  ws.replaceChildren(...worlds.map(w => new Option(w.name, w.id, false, w === current)));
  const ss = $<HTMLSelectElement>("scene");
  const want = q.get("scene") ?? current.cin.trailer ?? "";
  ss.replaceChildren(...Object.entries(current.cin.scenes).map(([id, s]) => new Option(`${(s.title as any)[lang] ?? (s.title as any).en} (${id})`, id, false, id === want)));
  $<HTMLSelectElement>("lang").value = lang;
  applyLook(current);
}

async function play(id: string) {
  const scene = current.cin.scenes[id];
  if (!scene) { $("problems").hidden = false; $("problems").textContent = UI[lang].none; return; }
  $("pick").hidden = true;
  const how = await playScene({ box: $("cut"), stage: $("cutStage"), skip: $<HTMLButtonElement>("cutSkip") }, scene, host(current), {
    backdrop: "own", id, palette: current.palette, speed: Number(q.get("speed")) > 0 ? Math.min(20, Number(q.get("speed"))) : speedOf(q),
  });
  document.body.dataset.ended = how;
  if (parent !== window) parent.postMessage({ type: how === "ended" ? "scene-end" : "scene-skip", scene: id }, location.origin);
  $("pick").hidden = false;
}

/** A file from outside: checked like any scenes file before it plays (its quests are its own). */
function load(raw: unknown, name: string) {
  const cin = asCinematics(raw);
  const problems = cin ? checkCinematics(cin, new Set(Object.keys(cin.quests ?? {}))) : ["not an alta.cinematics/0.1 file"];
  $("problems").hidden = !problems.length;
  $("problems").textContent = problems.slice(0, 8).join("\n");
  if (!cin || problems.length) return;
  current = { id: "file", name, palette: current.palette, roles: current.roles, fonts: current.fonts, cin };
  if (!worlds.some(w => w.id === "file")) worlds.push(current); else worlds[worlds.findIndex(w => w.id === "file")] = current;
  fill();
}

$<HTMLSelectElement>("world").onchange = e => { current = worlds.find(w => w.id === (e.target as HTMLSelectElement).value) ?? current; q.delete("scene"); fill(); };
$<HTMLSelectElement>("lang").onchange = e => { lang = (e.target as HTMLSelectElement).value as Lang; fill(); };
$("play").onclick = () => play($<HTMLSelectElement>("scene").value);
$<HTMLInputElement>("file").onchange = async e => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) try { load(JSON.parse(await f.text()), f.name); } catch (err) { load(null, f.name); } };
addEventListener("dragover", e => e.preventDefault());
addEventListener("drop", async e => { e.preventDefault(); const f = e.dataTransfer?.files[0]; if (f) try { load(JSON.parse(await f.text()), f.name); } catch { load(null, f.name); } });

(async () => {
  const src = q.get("src");
  // Only a same-origin path: the player never reaches another host.
  if (src && /^\/[^/]/.test(src)) { try { load(await (await fetch(src)).json(), src); } catch { load(null, src); } }
  fill();
  (window as any).__player = { worlds: worlds.map(w => w.id), get world() { return current.id; } };
  if (q.has("autoplay")) play(q.get("scene") ?? current.cin.trailer ?? Object.keys(current.cin.scenes)[0]);
})();
