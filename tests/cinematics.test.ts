// Lot C, cinematics: every scenes file is valid and complete, the rules of when a scene plays by itself, and the
// media route (read only, nothing outside its folders).
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { checkCinematics, SHOT_KINDS, type Cinematics } from "../core/cinematics/cinematics";
import { ENTITY_KINDS } from "../core/worldmodel/types";
import { upgradeGame } from "../core/quests/standard";
import { asCinematics, entries, introOf, outroFor, sceneLength, scenesAllowed, shouldAutoPlay, speedOf, trailerAllowed } from "../client/features/cinematics/catalog";
import branches from "../content/branches.json";
import { startServer, type Running } from "./helpers/server";

const ROOT = join(__dirname, "..");
const game = upgradeGame(branches);
const uids = new Set(game.branches.flatMap(b => b.quests.map(q => q.uid)));
const worlds = readdirSync(join(ROOT, "universes")).filter(d => !d.startsWith("_") && existsSync(join(ROOT, "universes", d, "universe.json")));
const files: [string, Cinematics][] = [
  ["content/cinematics.json", JSON.parse(readFileSync(join(ROOT, "content/cinematics.json"), "utf8"))],
  ...worlds.map(w => [`universes/${w}/cinematics.json`, JSON.parse(readFileSync(join(ROOT, "universes", w, "cinematics.json"), "utf8"))] as [string, Cinematics]),
];
const texts = (c: Cinematics) => Object.values(c.scenes).flatMap(s => [s.title, ...s.recap, ...(s.shots ?? []).flatMap((x: any) => [x.title, x.text].filter(Boolean))]);

describe("the scenes files", () => {
  it("every world has its own file", () => {
    expect(worlds.sort()).toEqual(["claw", "ember", "space"]);
    for (const w of worlds) expect(existsSync(join(ROOT, "universes", w, "cinematics.json")), w).toBe(true);
  });
  for (const [path, c] of files) {
    describe(path, () => {
      it("passes checkCinematics", () => expect(checkCinematics(c, uids, ENTITY_KINDS)).toEqual([]));
      it("has a trailer of 30 to 60 s, played by the engine", () => {
        const t = c.scenes[c.trailer!];
        expect(t?.shots?.length).toBeGreaterThan(6);
        expect(t.video).toBeUndefined();
        const s = sceneLength(t);
        expect(s).toBeGreaterThanOrEqual(30);
        expect(s).toBeLessThanOrEqual(60);
        expect(new Set(t.shots!.map(x => x.kind))).toEqual(new Set(SHOT_KINDS.filter(k => k !== "reveal")));
      });
      it("gives at least five quests an intro and an end", () => {
        const both = Object.entries(c.quests ?? {}).filter(([, q]) => q.intro && q.outro).map(([uid]) => uid);
        expect(both.length).toBeGreaterThanOrEqual(5);
        for (const uid of both) { expect(introOf(uid, c)).toBeTruthy(); expect(outroFor(uid, "campaign", c)).toBeTruthy(); }
      });
      it("has a scene for repair and daily quests", () => {
        expect(outroFor("_repair.x", "repair", c)?.id).toBe("type.repair");
        expect(outroFor("x.daily", "daily", c)?.id).toBe("type.daily");
      });
      it("says everything in English and in French, and every scene has a recap", () => {
        for (const t of texts(c)) { expect((t as any).en, JSON.stringify(t)).toBeTruthy(); expect((t as any).fr, JSON.stringify(t)).toBeTruthy(); }
        for (const [id, s] of Object.entries(c.scenes)) expect(s.recap.length, id).toBeGreaterThan(0);
      });
      it("keeps every scene short and every shot a built-in kind", () => {
        for (const [id, s] of Object.entries(c.scenes)) {
          if (id !== c.trailer) expect(sceneLength(s), id).toBeLessThanOrEqual(20);
          for (const x of s.shots ?? []) expect(SHOT_KINDS).toContain(x.kind);
        }
      });
    });
  }
  it("the worlds' trailers are their own (no two share a line)", () => {
    const lines = files.slice(1).map(([, c]) => new Set(c.scenes[c.trailer!].shots!.flatMap((s: any) => s.text ? [s.text.en] : [])));
    for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) expect([...lines[i]].filter(x => lines[j].has(x))).toEqual([]);
  });
});

describe("when a scene plays by itself", () => {
  const c = files[1][1];
  it("lists every scene for the menu: trailer, intros and ends, types", () => {
    const e = entries(c, "space");
    expect(e[0]).toMatchObject({ key: "trailer:space", kind: "trailer" });
    expect(e.filter(x => x.kind === "intro").length).toBeGreaterThanOrEqual(5);
    expect(e.filter(x => x.kind === "outro").length).toBeGreaterThanOrEqual(5);
    expect(e.some(x => x.key === "type:repair")).toBe(true);
    expect(new Set(e.map(x => x.key)).size).toBe(e.length);
    expect(entries(undefined, "x")).toEqual([]);
  });
  it("never twice, never during the guide", () => {
    const seen = new Set<string>(["intro:core.wake"]);
    const has = (k: string) => seen.has(k);
    expect(shouldAutoPlay("intro:core.team", has, false)).toBe(true);
    expect(shouldAutoPlay("intro:core.wake", has, false)).toBe(false);
    expect(shouldAutoPlay("intro:core.team", has, true)).toBe(false);
  });
  it("reads the address: no trailer with nointro or the forced guide; a speed for previews", () => {
    const q = (s: string) => new URLSearchParams(s);
    expect(trailerAllowed(q(""))).toBe(true);
    for (const s of ["nointro", "guide", "notrailer"]) expect(trailerAllowed(q(s))).toBe(false);
    expect(scenesAllowed(q("guide"))).toBe(true);
    expect(scenesAllowed(q("nointro"))).toBe(false);
    expect(speedOf(q("cinespeed=4"))).toBe(4);
    expect(speedOf(q("cinespeed=999"))).toBe(1);
    expect(speedOf(q(""))).toBe(1);
  });
  it("prefers a quest's own end over the scene of its type", () => {
    expect(outroFor("core.wake", "repair", c)?.id).toBe("wake.outro");
    expect(asCinematics({ schema: "other" })).toBeUndefined();
  });
});

describe("GET /api/media", () => {
  let s: Running; let dir: string;
  const get = (p: string, token = "test-token") => fetch(s.base + p, { headers: { "X-World-Token": token } });
  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), "world-media-"));
    mkdirSync(join(dir, "space"));
    writeFileSync(join(dir, "space", "wake.webm"), Buffer.from("fake-video"));
    writeFileSync(join(dir, "space", "notes.txt"), "not a media");
    writeFileSync(join(dir, "secret.mp4"), "outside a world");
    s = await startServer([], { WORLD_MEDIA_DIR: dir });
  }, 15000);
  afterAll(() => s?.stop());

  it("lists the media of each world", async () => {
    const r = await (await get("/api/media")).json();
    expect(r.media).toContainEqual({ world: "space", file: "wake.webm", path: "/api/media/space/wake.webm", bytes: 10, type: "video/webm" });
    expect(r.media.some((m: any) => m.file === "notes.txt" || m.file === "secret.mp4")).toBe(false);
  });
  it("serves a media file with its type, with the token only", async () => {
    const r = await get("/api/media/space/wake.webm");
    expect(r.status).toBe(200);
    expect(r.headers.get("content-type")).toBe("video/webm");
    expect(await r.text()).toBe("fake-video");
    expect((await get("/api/media/space/wake.webm", "wrong")).status).toBe(403);
  });
  it("refuses other types, unknown worlds and any way out of the folder", async () => {
    for (const p of ["/api/media/space/notes.txt", "/api/media/nowhere/wake.webm", "/api/media/space/..%2Fsecret.mp4", "/api/media/../secret.mp4", "/api/media/space/.hidden.mp4"])
      expect([403, 404], p).toContain((await get(p)).status);
  });
});
