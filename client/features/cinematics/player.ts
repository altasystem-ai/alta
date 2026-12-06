// The one player of scenes (alta.cinematics/0.1): a video when it can be read, else a page in a frame, else the
// shots played by the engine (card, pan, line, fx, reveal, and the kinds other lots register), else the recap as a
// narrated card. "Skip" (or Escape) always shows the recap, then "Continue". No game import: the game (through
// client/guide/cutscene.ts) and the standalone player (./standalone) give it a host.

import type { Cutscene, Shot } from "../../../core/cinematics/cinematics";
import { playMode } from "../../../core/cinematics/cinematics";
import type { Text } from "../../../core/quests/standard";
import { DEFAULT_PALETTE, hashOf, makeBackdrop, type Backdrop, type Palette } from "./backdrop";
import "./cinematics.css";

export interface PlayerEls { box: HTMLElement; stage: HTMLElement; skip: HTMLButtonElement }

export interface StageHost {
  /** A text in the player's language, with its variables filled ({name}). */
  text(x: Text): string;
  /** Labels of the player: skip, next (continue), recap (the recap's heading). */
  label(k: "skip" | "next" | "recap"): string;
  /** Name and colour of an agent, for its portrait in a line. */
  agent(role?: string): { name: string; color: string };
  /** Moves the camera of the live world (world backdrop only). */
  pan?(to: string, zoom: number | undefined, ms: number): Promise<void> | void;
  /** Where an entity is on screen, and its label (world backdrop only). */
  spot?(entity: string): { x: number; y: number; label?: string } | null;
  /** A readable address for a video (a served path may need the token). */
  media?(src: string): Promise<string>;
}

/** What a shot gets: the layers of the stage, the host, the clock and the particles. */
export interface ShotEnv {
  stage: HTMLElement; layer: HTMLElement; host: StageHost; world: boolean;
  /** Milliseconds of a shot's `dur`, at the player's speed. */
  ms(dur: number): number;
  hold(ms: number): Promise<void>;
  alive(): boolean;
  backdrop: Backdrop;
}
export type ShotPlay = (shot: Shot, env: ShotEnv) => Promise<void>;

export interface PlayOpts {
  /** "own": the scene paints its backdrop (trailers, standalone); "world": the live world shows through. */
  backdrop?: "own" | "world";
  palette?: Partial<Palette>;
  /** 1 = real time; tests and previews play faster. */
  speed?: number;
  /** Shot kinds registered by other lots (registerShot); they come before the built-in ones. */
  shot?(kind: string): ShotPlay | undefined;
  /** Id of the scene, for the DOM (data-scene) and tests. */
  id?: string;
  /** Called after each shot starts (index). */
  onShot?(i: number): void;
}

const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
const div = (cls: string, txt?: string) => { const n = document.createElement("div"); n.className = cls; if (txt !== undefined) n.textContent = txt; return n; };
const node = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", txt?: string) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt !== undefined) n.textContent = txt; return n; };

/** The built-in shots of the engine. */
export const BUILTIN: Record<string, ShotPlay> = {
  async card(s, env) {
    if (s.kind !== "card") return;
    const ms = env.ms(s.dur), c = div("cineCard");
    c.style.setProperty("--d", `${ms}ms`);
    if (s.title) c.append(node("h1", "", env.host.text(s.title)));
    if (s.text) c.append(node("p", "", env.host.text(s.text)));
    env.layer.append(c);
    await env.hold(ms);
    c.remove();
  },
  async line(s, env) {
    if (s.kind !== "line") return;
    const ms = env.ms(s.dur), a = env.host.agent(s.who), c = div("cineLine");
    c.style.setProperty("--d", `${ms}ms`);
    if (s.who) {
      const p = div("cinePortrait"); p.style.color = a.color;
      c.append(p, node("b", "", a.name));
    }
    c.append(node("p", "", env.host.text(s.text)));
    env.layer.append(c);
    await env.hold(ms);
    c.remove();
  },
  async pan(s, env) {
    if (s.kind !== "pan") return;
    const ms = env.ms(s.dur);
    if (env.world && env.host.pan) { await Promise.race([env.host.pan(s.to, s.zoom, ms), env.hold(ms)]); return; }
    // Own backdrop: every target is a stable place of the field; "wide" pulls back, "centre" comes home.
    const h = hashOf(s.to), place = s.to === "centre" ? { x: 0, y: 0 } : s.to === "edge" ? { x: 0, y: 320 } : s.to === "wide" ? { x: 0, y: 0 } : { x: Math.cos(h * 6.283) * 380, y: Math.sin(h * 6.283) * 260 };
    env.backdrop.panTo(place.x, place.y, s.zoom ?? (s.to === "wide" ? 0.7 : 1.15), ms);
    await env.hold(ms);
  },
  async fx(s, env) {
    if (s.kind !== "fx") return;
    const ms = env.ms(s.dur);
    if (s.name === "burst") env.backdrop.burst(innerWidth / 2, innerHeight * 0.45, 110);
    else if (s.name === "letterbox") env.stage.classList.add("cineTall");
    else {
      const f = div(s.name === "flash" ? "cineFlash" : "cineRings");
      f.style.setProperty("--d", `${Math.min(ms, 1800)}ms`);
      if (s.name === "rings") f.append(node("i"), node("i"), node("i"));
      env.layer.append(f);
      setTimeout(() => f.remove(), Math.max(ms, 600));
    }
    await env.hold(ms);
  },
  async reveal(s, env) {
    if (s.kind !== "reveal") return;
    let ms = env.ms(s.dur);
    // Over the live world, the camera first glides to the entity, then it appears.
    if (env.world && env.host.pan) { const glide = Math.round(ms * 0.35); await Promise.race([env.host.pan(s.entity, undefined, glide), env.hold(glide)]); ms -= glide; }
    if (!env.alive()) return;
    const at = (env.world && env.host.spot?.(s.entity)) || { x: innerWidth / 2, y: innerHeight * 0.45, label: undefined };
    const r = div("cineReveal");
    r.style.left = `${at.x}px`; r.style.top = `${at.y}px`; r.style.setProperty("--d", `${ms}ms`);
    r.append(node("i"), node("i"));
    if (at.label) r.append(node("b", "", at.label));
    env.layer.append(r);
    env.backdrop.burst(at.x, at.y, 60);
    // The camera may still be moving: the rings stay on the entity.
    let follow = true;
    const track = () => {
      const p = follow && env.world ? env.host.spot?.(s.entity) : null;
      if (p) { r.style.left = `${p.x}px`; r.style.top = `${p.y}px`; }
      if (follow) requestAnimationFrame(track);
    };
    requestAnimationFrame(track);
    await env.hold(ms);
    follow = false;
    r.remove();
  },
};


let playing = false;
/** True while a scene plays (the game holds its keys). */
export const isPlaying = () => playing;

/** Plays one scene in `els`; resolves when it ends or when its recap is closed. */
export function playScene(els: PlayerEls, c: Cutscene, host: StageHost, opts: PlayOpts = {}): Promise<"ended" | "skipped"> {
  const { box, stage, skip } = els;
  const speed = Math.max(0.1, opts.speed ?? 1);
  const pal: Palette = { ...DEFAULT_PALETTE, ...(opts.palette ?? {}) };
  const world = opts.backdrop === "world";
  return new Promise(resolve => {
    playing = true;
    let done = false, recapShown = false;
    const cleanups: (() => void)[] = [];
    stage.replaceChildren();
    stage.className = "";
    box.className = "";
    box.hidden = false;
    box.dataset.scene = opts.id ?? "";
    box.dataset.mode = "";
    box.dataset.shot = "";
    document.body.classList.add("cine");
    const backdrop = makeBackdrop(box, pal, !world);
    cleanups.push(() => backdrop.stop());

    const finish = (how: "ended" | "skipped") => {
      for (const f of cleanups.splice(0)) { try { f(); } catch { /* a cleanup never stops the end */ } }
      box.hidden = true;
      box.className = "";
      stage.className = "";
      stage.replaceChildren();
      document.body.classList.remove("cine");
      playing = false;
      resolve(how);
    };
    const recap = () => {
      if (done) return; done = true; recapShown = true;
      box.dataset.mode = "recap";
      box.classList.remove("cineShots", "cineWorld");
      backdrop.setOpaque(true);
      stage.replaceChildren();
      stage.className = "";
      const card = div("cutRecap");
      card.append(node("small", "", host.label("recap")), node("h2", "", host.text(c.title)));
      const ul = node("ul"); for (const r of c.recap) ul.append(node("li", "", host.text(r)));
      const go = node("button", "btn primary", host.label("next"));
      go.onclick = () => finish("skipped");
      card.append(ul, go);
      stage.append(card);
      skip.hidden = true;
      go.focus();
    };
    const end = () => { if (done) return; done = true; finish("ended"); };
    skip.hidden = false;
    skip.textContent = host.label("skip");
    skip.onclick = recap;
    // While a scene plays, the world does not hear the keyboard; Escape skips, Enter closes the recap.
    const keys = (e: KeyboardEvent) => {
      e.stopImmediatePropagation();
      if (e.key === "Escape" && !done) { e.preventDefault(); recap(); }
      else if ((e.key === "Enter" || e.key === " ") && recapShown) { e.preventDefault(); finish("skipped"); }
    };
    addEventListener("keydown", keys, true);
    cleanups.push(() => removeEventListener("keydown", keys, true));

    const mode = playMode(c);
    const fallback = () => { if (!done) (c.shots?.length ? shots() : narrated()); };
    if (mode === "video") video();
    else if (mode === "page") page();
    else fallback();

    async function video() {
      box.dataset.mode = "video";
      let src = c.video!;
      try { if (host.media) src = await host.media(src); } catch { page(); return; }
      if (done) return;
      const v = node("video") as HTMLVideoElement;
      v.src = src; v.autoplay = true; v.playsInline = true; v.playbackRate = Math.min(4, speed);
      v.onended = end;
      v.onerror = () => { v.remove(); c.page ? page() : fallback(); };
      stage.append(v);
    }
    function page() {
      if (!c.page) { fallback(); return; }
      box.dataset.mode = "page";
      stage.replaceChildren();
      const f = node("iframe", "cinePage") as HTMLIFrameElement;
      f.src = c.page;
      // The page tells its end or its skip (the film: "film-end", "film-skip"), from the same origin only.
      const msg = (e: MessageEvent) => {
        if (e.origin !== location.origin) return;
        const t = typeof e.data === "string" ? e.data : e.data?.type;
        if (t === "film-end" || t === "scene-end") end();
        else if (t === "film-skip" || t === "scene-skip") recap();
      };
      addEventListener("message", msg);
      cleanups.push(() => removeEventListener("message", msg));
      stage.append(f);
    }
    async function shots() {
      box.dataset.mode = "shots";
      box.classList.add("cineShots");
      if (world) box.classList.add("cineWorld");
      stage.classList.add("cineStage");
      const layer = div("cineLayer");
      stage.append(div("cineBar top"), layer, div("cineBar bottom"));
      const env: ShotEnv = {
        stage, layer, host, world, backdrop,
        ms: d => Math.round(d * 1000 / speed),
        alive: () => !done,
        hold: ms => new Promise(r => { const t0 = performance.now(); const tick = () => (done || performance.now() - t0 >= ms) ? r() : setTimeout(tick, Math.min(50, ms)); tick(); }),
      };
      const list = c.shots ?? [];
      for (let i = 0; i < list.length && !done; i++) {
        const s = list[i];
        box.dataset.shot = String(i);
        opts.onShot?.(i);
        const play = opts.shot?.(s.kind) ?? BUILTIN[s.kind];
        try { if (play) await play(s, env); else await env.hold(env.ms(s.dur)); }
        catch (e) { console.warn(`shot ${s.kind}:`, e); }
      }
      if (done) return;
      box.classList.add("cineOut");
      await wait(Math.min(700, 700 / speed));
      end();
    }
    // No video, no page, no shots: the recap plays as a narrated title card, line by line.
    function narrated() {
      box.dataset.mode = "narrated";
      stage.replaceChildren();
      const card = div("cutCard");
      card.append(node("h1", "", host.text(c.title)));
      stage.append(card);
      const step = 2600 / speed, first = 1200 / speed;
      c.recap.forEach((r, i) => setTimeout(() => { if (!done) card.append(node("p", "", host.text(r))); }, first + i * step));
      setTimeout(() => { if (!done) { skip.textContent = host.label("next"); skip.onclick = end; } }, first + c.recap.length * step);
    }
  });
}
