// The page "Create a world": a description, the agreement to send it (shown with the exact text, ticked by the
// player), the preview of the draft drawn by the parametric renderer on the real map, then activate or archive.
// Nothing is ever deleted. All texts from the server are shown as text (textContent), never as HTML.

import type { App } from "../../app/registry";
import type { Universe } from "../../../core/universe/contract";
import { RING, type Layout } from "../../../core/layout/layout";
import { AGENT_ROLES } from "../../../core/worldmodel/types";
import type { PackFull, PackSummary } from "./worlds";

export interface ForgeInfo { mode: "offline" | "claude"; model: string | null; keySet: boolean; axes: string[]; limits: { min: number; max: number } }

/** What the page keeps between two renders (the window is redrawn when the game changes). */
export const F = {
  description: "",
  axes: new Set<string>(),
  consent: false,
  busy: false,
  info: null as ForgeInfo | null,
  list: [] as PackSummary[],
  shown: null as PackFull | null,
  problems: [] as string[],
};

/** After a creation the form starts again empty: no text, no axis, no agreement (each world is asked for on its own). */
export function resetForm() {
  F.description = "";
  F.axes = new Set<string>();
  F.consent = false;
}

export interface PageActions {
  create(): Promise<void>;
  preview(id: string): Promise<void>;
  activate(id: string): Promise<void>;
  archive(id: string): Promise<void>;
  universeOf(p: PackFull): Universe | null;
}

/** Draws a universe on a canvas over the real map, still and fitted (the preview). Stops when the canvas leaves. */
export function drawPreview(canvas: HTMLCanvasElement, u: Universe, lay: Layout | undefined, world: any) {
  const ctx = canvas.getContext("2d");
  if (!ctx || !lay) return;
  const W = canvas.width, H = canvas.height;
  // The heart of the map: the core, its four agents and the first ring, as the player first sees it.
  const zoom = Math.min(W / (RING * 3.2), H / (RING * 1.9));
  const cx = 0, cy = RING * 0.15;
  const cam = { x: cx, y: cy, w: W / zoom, h: H / zoom, zoom };
  const byId = new Map(lay.placed.map(p => [p.e.id, p]));
  const t0 = performance.now();
  const frame = (now: number) => {
    if (!canvas.isConnected) return;
    const t = (now - t0) / 1000;
    const d = { ctx, t, palette: u.palette };
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.setTransform(zoom, 0, 0, zoom, W / 2 - cx * zoom, H / 2 - cy * zoom);
    try {
      u.renderer.background(d, cam, lay, world);
      for (const l of lay.links) { const a = byId.get(l.from), c = byId.get(l.to); if (a && c) u.renderer.link(d, a, c, l.kind); }
      for (const p of [...lay.placed].sort((a, c) => a.y - c.y)) u.renderer.entity(d, p, false, (t / 4 + (p.x % 7) / 7) % 1);
      u.renderer.avatar(d, lay.spawn.x, lay.spawn.y, 0, false);
      u.renderer.foreground?.(d, cam, lay);
    } catch (e) { console.warn("forge preview:", e); return; }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

export function renderPage(app: App, root: HTMLElement, act: PageActions) {
  const { el, button } = app.ui;
  const T = app.T;
  const body = el("div", "col wide fwrap");
  body.dataset.forge = "page";
  root.append(body);
  body.append(el("h2", "", T("forge.title")), el("p", "gloss", T("forge.gloss")));

  const on = !!app.S.caps?.forge;
  if (!on) body.append(el("p", "gloss fwhy", T("forge.off")));
  else {
    const form = el("div", "fform");
    form.append(el("small", "flabel", T("forge.describe")));
    const ta = el("textarea", "ftext");
    ta.rows = 4; ta.maxLength = F.info?.limits.max ?? 2000; ta.placeholder = T("forge.placeholder"); ta.value = F.description;
    ta.dataset.forge = "description";
    form.append(ta);
    form.append(el("small", "flabel", T("forge.axes")));
    const axes = el("div", "faxes");
    for (const a of F.info?.axes ?? []) {
      const l = el("label", "faxis");
      const c = el("input"); c.type = "checkbox"; c.checked = F.axes.has(a); c.dataset.axis = a;
      c.onchange = () => { if (c.checked) F.axes.add(a); else F.axes.delete(a); };
      l.append(c, document.createTextNode(T(`forge.axis.${a}`)));
      axes.append(l);
    }
    form.append(axes);
    // The agreement: what leaves, to whom, and the exact text, shown before the click.
    const consent = el("div", "fconsent");
    const online = F.info?.mode === "claude";
    consent.append(el("p", "", online ? T("forge.consent.claude", { model: F.info?.model ?? "" }) : T("forge.consent.offline")));
    const quote = el("blockquote", "fquote", F.description || "…");
    consent.append(quote);
    if (online && !F.info?.keySet) consent.append(el("p", "fwhy", T("forge.nokey")));
    const lab = el("label", "fagree");
    const chk = el("input"); chk.type = "checkbox"; chk.checked = F.consent; chk.dataset.forge = "consent";
    lab.append(chk, document.createTextNode(online ? T("forge.consent.check") : T("forge.consent.checkOffline")));
    consent.append(lab);
    form.append(consent);
    const min = F.info?.limits.min ?? 8;
    const go = button(F.busy ? T("forge.creating") : T("forge.create"), "btn primary fcreate", async () => { await act.create(); }, true);
    go.dataset.forge = "create";
    const sync = () => { go.disabled = F.busy || !F.consent || F.description.trim().length < min; };
    // Changing the text withdraws the agreement: it was given for the text shown.
    ta.oninput = () => { F.description = ta.value; quote.textContent = ta.value || "…"; if (F.consent) { F.consent = false; chk.checked = false; } sync(); };
    chk.onchange = () => { F.consent = chk.checked; sync(); };
    sync();
    form.append(el("div", "ctl"));
    form.lastElementChild!.append(go);
    body.append(form);
  }

  if (F.problems.length) {
    const box = el("div", "fproblems");
    box.append(el("b", "", T("forge.refused")));
    const ul = el("ul");
    for (const p of F.problems.slice(0, 12)) ul.append(el("li", "", p));
    box.append(ul);
    body.append(box);
  }

  if (F.shown) body.append(previewBox(app, F.shown, act));

  body.append(el("h3", "", T("forge.list")));
  if (!F.list.length) body.append(el("p", "gloss", T("forge.none")));
  const list = el("div", "flist");
  for (const p of F.list) {
    const row = el("div", `fitem ${p.state}`);
    row.dataset.world = p.id; row.dataset.state = p.state;
    const name = el("b", "", p.name);
    const st = el("span", `fstate ${p.state}`, T(`forge.state.${p.state}`));
    const by = el("small", "gloss", p.by === "offline" ? T("forge.by.offline") : T("forge.by.model", { model: p.by }));
    const ctl = el("div", "ctl");
    ctl.append(button(T("forge.preview"), "btn small", () => act.preview(p.id)));
    if (p.state !== "active") ctl.append(button(T("forge.activate"), "btn small primary", () => act.activate(p.id), !p.ok));
    if (p.state !== "archived") ctl.append(button(T("forge.archive"), "btn small", () => act.archive(p.id)));
    row.append(name, st, by, ctl);
    list.append(row);
  }
  body.append(list, el("p", "gloss", T("forge.never")));
}

function previewBox(app: App, p: PackFull, act: PageActions): HTMLElement {
  const { el, button } = app.ui;
  const T = app.T;
  const box = el("div", "fpreview");
  box.dataset.preview = p.id;
  const u = act.universeOf(p);
  // The pack's texts in the player's language (the French words are in copy/fr: tagline, vocab.*).
  const copy = ((p.pack.copy as Record<string, Record<string, unknown>>)[app.S.lang] ?? p.pack.copy.en) as Record<string, unknown>;
  const say = (key: string, d: string) => (typeof copy?.[key] === "string" ? (copy[key] as string) : d);
  const head = el("div", "fhead");
  const title = el("div");
  title.append(el("h3", "", p.name), el("p", "gloss", say("tagline", p.tagline)));
  const ctl = el("div", "ctl");
  if (p.state !== "active") { const b = button(T("forge.activate"), "btn primary", () => act.activate(p.id), !p.ok || !u); b.dataset.forge = "activate"; ctl.append(b); }
  if (p.state !== "archived") { const b = button(T("forge.archive"), "btn", () => act.archive(p.id)); b.dataset.forge = "archive"; ctl.append(b); }
  head.append(title, ctl);
  box.append(head);
  const cv = el("canvas", "fcanvas");
  cv.width = 760; cv.height = 380;
  box.append(cv);
  if (u) drawPreview(cv, u, app.S.lay, app.S.world);
  const facts = el("div", "ffacts");
  const words = el("div");
  words.append(el("small", "flabel", T("forge.words")));
  const ul = el("ul", "fwords");
  const v = p.pack.vocabulary;
  for (const r of AGENT_ROLES) ul.append(el("li", "", `${say(`vocab.role.${r}`, v.roles[r].label)} · ${say(`vocab.role.${r}.creature`, v.roles[r].creature)}`));
  for (const k of ["module", "automation", "device", "market"] as const) ul.append(el("li", "", say(`vocab.kind.${k}`, v.kinds[k].label)));
  ul.append(el("li", "", `${say("vocab.level", v.level.label)} · ${say("vocab.xp", v.xp.label)}`));
  words.append(ul);
  const pal = el("div");
  pal.append(el("small", "flabel", T("forge.palette")));
  const sw = el("div", "fswatches");
  for (const [k, c] of Object.entries(p.pack.palette)) { const s = el("span", "fswatch"); s.style.background = c; s.title = k; sw.append(s); }
  pal.append(sw);
  const intro = el("div");
  intro.append(el("small", "flabel", T("forge.intro")));
  const lines = Array.isArray(copy?.intro) ? (copy.intro as string[]) : [];
  for (const l of lines) intro.append(el("p", "fline", l));
  facts.append(words, pal, intro);
  box.append(facts);
  return box;
}
