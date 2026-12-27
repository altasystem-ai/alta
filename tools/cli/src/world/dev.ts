// `alta world dev <dir>`: plays the game in demo with the local content, read only. It never touches the repository: it
// stages a copy of the game in a temporary folder (client, core, content, universes, server, the fake programs), puts
// the content in its place, builds the client there and runs the server in demo, sandboxed (temporary home, fake
// programs only: no real runtime, nothing written outside the stage).
//
//   quest pack (alta.quests)  → content/quests/dev-<name>.json      game (alta.game)   → content/branches.json
//   guide (alta.onboarding)   → the guide of every world             scenes (alta.cinematics) → the scenes of every world
//   universe pack             → universes/<id>/, opened first, drawn by a preview renderer until lot W's parametric one
//   chart (chart.json)        → its quests and its universe pack, as above

import { spawn, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { createServer } from "node:net";
import { pathToFileURL } from "node:url";
import { readChart } from "../../../../packages/sdk/src/node";
import { worldOf, type UniversePack } from "../../../../packages/sdk/src/world/index";
import { check, formatCheck, type CheckReport } from "../check";
import { readJson, repoRoot } from "../repo";
import { universeFolder } from "./lint";

export interface Stage { dir: string; placed: string[]; universe?: string; check: CheckReport }

// packages/ui and ui-core: the game draws its quest panel with them.
const COPY = ["client", "core", "runtimes", "engine/chart.json", "content", "universes", "server", "tests/fakes", "packages/ui", "packages/ui-core", "vite.config.ts", "package.json", "tsconfig.json"];
const json = (v: unknown) => JSON.stringify(v, null, 1) + "\n";
const FONT_FAMILIES: Record<string, string> = {
  grotesk: "ui-sans-serif, system-ui, sans-serif", serif: "ui-serif, Georgia, serif", mono: "ui-monospace, Menlo, monospace", rounded: "ui-rounded, system-ui, sans-serif",
};

/** The universe folder a pack becomes in the stage (data, plus the preview renderer). */
export function packToFolder(pk: UniversePack, dir: string): void {
  mkdirSync(join(dir, "copy"), { recursive: true });
  const m = pk.manifest;
  writeFileSync(join(dir, "universe.json"), json({ ...m, order: -1, fonts: { display: FONT_FAMILIES[m.fonts.display] ?? FONT_FAMILIES.grotesk, body: FONT_FAMILIES[m.fonts.body] ?? FONT_FAMILIES.grotesk } }));
  writeFileSync(join(dir, "vocabulary.json"), json(pk.vocabulary));
  writeFileSync(join(dir, "palette.json"), json(pk.palette));
  for (const [lang, c] of Object.entries(pk.copy)) if (c) writeFileSync(join(dir, "copy", `${lang}.json`), json(c));
  writeFileSync(join(dir, "onboarding.json"), json(pk.onboarding));
  if (pk.cinematics) writeFileSync(join(dir, "cinematics.json"), json(pk.cinematics));
  writeFileSync(join(dir, "art.json"), json(pk.art));
  writeFileSync(join(dir, "render.ts"), PREVIEW_RENDERER);
}

/** Stages the game with the content of `dir` (checked first: invalid content is not staged). */
export async function prepare(dir: string, opts: { cwd?: string; root?: string } = {}): Promise<Stage> {
  const root = opts.root ?? repoRoot();
  if (!root) throw new Error("alta world dev runs from the Alta OS repository (set ALTA_ROOT to it)");
  const report = await check([dir], { cwd: opts.cwd });
  if (!report.ok) throw Object.assign(new Error(`the content does not pass alta lint:\n${formatCheck(report)}`), { report });
  // The real path: the server only starts when the path it is run by is its own (no /var → /private/var link).
  const stage = realpathSync(mkdtempSync(join(tmpdir(), "alta-dev-")));
  for (const p of COPY) if (existsSync(join(root, p))) cpSync(join(root, p), join(stage, p), { recursive: true, verbatimSymlinks: true, filter: (src: string) => !/(^|\/)(node_modules|dist)(\/|$)/.test(src.slice(root.length)) });
  symlinkSync(join(root, "node_modules"), join(stage, "node_modules"));
  // The world creator's library, built here and copied with its build: the staged server lists and forges worlds
  // through it (/api/universes), and its sources are not staged, so the copy is never rebuilt there.
  const forge = join(root, "tools", "forge", "build.mjs");
  if (existsSync(forge)) {
    await (await import(pathToFileURL(forge).href)).ensureForge();
    for (const f of ["build.mjs", "denylist.json", "dist"]) if (existsSync(join(root, "tools", "forge", f))) cpSync(join(root, "tools", "forge", f), join(stage, "tools", "forge", f), { recursive: true, filter: (src: string) => !/\.tmp-/.test(src) });
  }
  mkdirSync(join(stage, "content", "quests"), { recursive: true });
  const placed: string[] = [];
  let universe: string | undefined;
  const cwd = opts.cwd ?? process.cwd();
  const everyWorld = (file: string, doc: unknown) => {
    writeFileSync(join(stage, "content", file), json(doc));
    for (const u of readdirSync(join(stage, "universes")).filter((x: string) => !x.startsWith("_"))) writeFileSync(join(stage, "universes", u, file), json(doc));
  };
  const addPack = (pk: UniversePack) => { packToFolder(pk, join(stage, "universes", pk.manifest.id)); universe = pk.manifest.id; placed.push(`universes/${pk.manifest.id}/`); };
  for (const f of report.files) {
    const at = resolve(cwd, f.path);
    // A folder is a universe: hand-written (copied as is) or a pack folder (assembled).
    const isDir = statSync(at).isDirectory();
    const doc = (f.kind === "universe-folder" ? undefined : f.kind === "chart" ? readChart(isDir ? at : dirname(at)) : isDir ? universeFolder(join(at, "universe.json"))?.doc : readJson(at)) as any;
    const name = basename(f.path).replace(/\.json$/, "");
    if (f.kind === "quests") { writeFileSync(join(stage, "content", "quests", `dev-${name}.json`), json(doc)); placed.push(`content/quests/dev-${name}.json`); }
    else if (f.kind === "game") { writeFileSync(join(stage, "content", "branches.json"), json(doc)); placed.push("content/branches.json"); }
    else if (f.kind === "onboarding") { everyWorld("onboarding.json", doc); placed.push("onboarding.json (every world)"); }
    else if (f.kind === "cinematics") { everyWorld("cinematics.json", doc); placed.push("cinematics.json (every world)"); }
    else if (f.kind === "universe") addPack(doc);
    else if (f.kind === "universe-folder") { const id = basename(resolve(cwd, f.path)); cpSync(resolve(cwd, f.path), join(stage, "universes", id), { recursive: true }); universe = id; placed.push(`universes/${id}/`); }
    else if (f.kind === "chart") {
      // What the chart carries for the game: its World extension's quests and universe.
      const w = worldOf(doc) as any;
      if (/^alta\.quests\/0\.[23]$/.test(w?.quests?.schema ?? "")) { writeFileSync(join(stage, "content", "quests", `dev-${doc.id}.json`), json(w.quests)); placed.push(`content/quests/dev-${doc.id}.json`); }
      else if (w?.quests) {
        const g = readJson(join(stage, "content", "branches.json")) as any;
        g.branches.push(w.quests);
        writeFileSync(join(stage, "content", "branches.json"), json(g));
        placed.push("content/branches.json (+ the chart's branch)");
      }
      if (w?.universe) addPack(w.universe);
    }
  }
  return { dir: stage, placed, universe, check: report };
}

/** Builds the client of a stage (vite, in the stage). */
export function buildStage(stage: string): { ok: boolean; out: string } {
  const vite = join(stage, "node_modules", "vite", "bin", "vite.js");
  const r = spawnSync(process.execPath, [vite, "build", "--logLevel", "error"], { cwd: stage, encoding: "utf8" });
  return { ok: r.status === 0, out: `${r.stdout ?? ""}${r.stderr ?? ""}` };
}

/** The environment of the server of a stage: sandbox on, temporary home, fake programs only. */
export function stageEnv(stage: string, token?: string): Record<string, string> {
  const home = join(stage, "home");
  mkdirSync(home, { recursive: true });
  const fakes = join(stage, "tests", "fakes");
  return {
    ALTA_USER_HOME: home, ALTA_SANDBOX: "1", ALTA_BIN_PATH: join(fakes, "bin"),
    FAKE_LOG: join(home, "calls.jsonl"), ...(token ? { ALTA_TOKEN: token } : {}),
  };
}

/** The port `alta world dev` tries first. */
export const DEV_PORT = 8797;
/** Whether nothing listens on this port of 127.0.0.1. */
export const portFree = (port: number): Promise<boolean> => new Promise(r => {
  const s = createServer();
  s.once("error", () => r(false));
  s.listen(port, "127.0.0.1", () => s.close(() => r(true)));
});
/** The first free port of the range, or undefined. */
export async function freePort(from: number, to: number): Promise<number | undefined> {
  for (let p = from; p <= to; p++) if (await portFree(p)) return p;
  return undefined;
}

/** Runs `alta world dev`: prepare, build, serve until interrupted. Returns the exit code. */
export async function dev(dir: string, opts: { cwd?: string; port?: number; prepareOnly?: boolean; keep?: boolean; out: (s: string) => void; err: (s: string) => void }): Promise<number> {
  let stage: Stage;
  try { stage = await prepare(dir, { cwd: opts.cwd }); }
  catch (e) { opts.err((e as Error).message); return 1; }
  opts.out(`staged in ${stage.dir}\n${stage.placed.map(p => `  + ${p}`).join("\n")}`);
  if (stage.universe) opts.out(`  the universe ${stage.universe} opens first; it is drawn by a simple preview renderer`);
  if (opts.prepareOnly) return 0;
  const b = buildStage(stage.dir);
  if (!b.ok) { opts.err(`build failed:\n${b.out}`); return 1; }
  // The default port, or the next free one; a port asked for that is taken is said plainly.
  const port = opts.port ?? await freePort(DEV_PORT, DEV_PORT + 20);
  if (port === undefined) { opts.err(`no free port between ${DEV_PORT} and ${DEV_PORT + 20}: pass one with --port <n>`); return 1; }
  if (opts.port !== undefined && !(await portFree(opts.port))) { opts.err(`port ${opts.port} is already in use on 127.0.0.1: pass another with --port <n>, or leave --port out to take a free one`); return 1; }
  // The staged game is the page at `/` (--ui): an author looks at the game alone, without Alta OS's page around it.
  const child = spawn(process.execPath, [join(stage.dir, "server", "server.mjs"), "--demo", "--port", String(port), "--ui", join(stage.dir, "dist")], { cwd: stage.dir, env: { ...process.env, ...stageEnv(stage.dir) }, stdio: ["ignore", "pipe", "pipe"] });
  child.stdout.on("data", (c: unknown) => opts.out(String(c).trimEnd()));
  child.stderr.on("data", (c: unknown) => opts.err(String(c).trimEnd()));
  const stop = () => child.kill();
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
  const code: number = await new Promise(r => child.on("exit", (c: number | null) => r(c ?? 0)));
  if (!opts.keep) rmSync(stage.dir, { recursive: true, force: true });
  return code;
}

/** Draws a pack's art direction simply: one disc or polygon per glyph, its links, its ground. Replaced by lot W. */
export const PREVIEW_RENDERER = `// Written by \`alta world dev\`: a preview of this pack's art direction (alta.art/0.1). The parametric renderer (lot W)
// replaces it; until then each glyph is a disc or a polygon of its colour, with its glow and layers.
import type { Camera, Draw, Renderer } from "../../core/universe/contract";
import type { Placed } from "../../core/layout/layout";
import art from "./art.json";

type G = { shape: string; size: number; fill: string; stroke?: string; sides?: number; glow?: number; spin?: number; layers?: G[] };
const A = art as any;
const col = (f: string | undefined, p: Record<string, string>) => (!f ? p.accent : f.startsWith("#") ? f : p[f] ?? p.accent);
const SIDES: Record<string, number> = { poly: 6, star: 5, crystal: 4, gear: 8, spire: 3, shell: 7, leaf: 2, flame: 3, drop: 0, orb: 0, ring: 0, blob: 0 };

function glyph(d: Draw, g: G | undefined, x: number, y: number, scale = 1) {
  if (!g) return;
  const { ctx, palette, t } = d;
  const r = (g.size / 2) * scale;
  const fill = col(g.fill, palette as any);
  if (g.glow) { ctx.save(); ctx.globalAlpha = g.glow * 0.5; ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r * 1.8, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
  const n = g.sides ?? SIDES[g.shape] ?? 0;
  ctx.beginPath();
  if (n >= 3) {
    const a0 = (g.spin ?? 0) * t;
    for (let i = 0; i < n; i++) { const a = a0 + (i / n) * Math.PI * 2; const rr = g.shape === "star" && i % 2 ? r * 0.5 : r; ctx[i ? "lineTo" : "moveTo"](x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.closePath();
  } else ctx.arc(x, y, r, 0, Math.PI * 2);
  if (g.shape === "ring") { ctx.strokeStyle = fill; ctx.lineWidth = Math.max(2, r * 0.25); ctx.stroke(); }
  else { ctx.fillStyle = fill; ctx.fill(); }
  if (g.stroke) { ctx.strokeStyle = col(g.stroke, palette as any); ctx.lineWidth = 2; ctx.stroke(); }
  for (const l of g.layers ?? []) glyph(d, l, x, y, scale);
}

export const renderer: Renderer = {
  background(d: Draw, cam: Camera) {
    const { ctx, palette } = d;
    const cols: string[] = (A.ground?.colors ?? ["bg"]).map((f: string) => col(f, palette as any));
    const x0 = cam.x - cam.w / 2 - 50, y0 = cam.y - cam.h / 2 - 50;
    const g = ctx.createLinearGradient(x0, y0, x0, y0 + cam.h + 100);
    cols.forEach((c, i) => g.addColorStop(cols.length > 1 ? i / (cols.length - 1) : 0, c));
    ctx.fillStyle = g;
    ctx.fillRect(x0, y0, cam.w + 100, cam.h + 100);
  },
  link(d: Draw, a: Placed, b: Placed, kind: "flow" | "cycle" | "control") {
    const l = A.links?.[kind] ?? { style: "line", width: 1, color: "line" };
    const { ctx, palette } = d;
    ctx.save();
    ctx.strokeStyle = col(l.color, palette as any);
    ctx.lineWidth = l.width;
    ctx.setLineDash(l.style === "dash" ? [8, 6] : l.style === "dots" ? [2, 6] : []);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.restore();
  },
  entity(d: Draw, p: Placed, focus: boolean) {
    const k = p.e.kind;
    const g: G | undefined = k === "core" ? A.core : k === "agent" ? A.agents?.[p.e.role ?? ""] ?? A.core : A.kinds?.[k];
    glyph(d, g, p.x, p.y, focus ? 1.2 : 1);
  },
  avatar(d: Draw, x: number, y: number) { glyph(d, A.avatar, x, y); },
};
`;
