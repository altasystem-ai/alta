// A chart installed from a folder that has since gone away (an app or a checkout replaced or deleted) is still read
// from the copy its release keeps: its page, its remove quest and its forget all work (server/lib/release-folder.mjs).
// And no reader of a release's chart reads `folder` alone again.
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchServer, sandboxEnv, type Running } from "./helpers/server";

const ROOT = join(import.meta.dirname, "..");

describe("a chart whose install folder is gone", () => {
  const catalog = mkdtempSync(join(tmpdir(), "alta-catalog-"));
  cpSync(join(ROOT, "examples/chart-agent/teaser-editor"), join(catalog, "teaser-editor"), { recursive: true });
  const env = sandboxEnv(undefined, { ALTA_CHARTS: catalog });
  let srv: Running | undefined, base = "", H: Record<string, string> = {};
  const post = async (path: string, body: unknown) => { const r = await fetch(base + path, { method: "POST", headers: H, body: JSON.stringify(body) }); return { status: r.status, body: await r.json() }; };
  const get = async (path: string) => (await fetch(base + path, { headers: H })).json();
  const game = async () => { await new Promise(r => setTimeout(r, 2100)); return get("/api/game?fresh=1"); };
  const quest = (g: any, uid: string) => g.game.branches.flatMap((b: any) => b.quests).find((q: any) => q.uid === uid);

  beforeAll(async () => {
    srv = await launchServer(["--allow-install", "--allow-setup"], { env });
    base = srv.base;
    H = { "X-Alta-Token": "test-token", Origin: base, "Content-Type": "application/json" };
  });
  afterAll(async () => { await srv?.stop(); rmSync(catalog, { recursive: true, force: true }); });

  it("is read from its kept copy: removed, then forgotten", async () => {
    const a = await post("/api/charts/install", { id: "teaser-editor", values: { rushes: "~/Movies/Alta/inbox" } });
    expect(a.status, JSON.stringify(a.body)).toBe(200);
    const rel = join(env.ALTA_USER_HOME, ".local/state/alta/spaces/default/charts/teaser-editor/release.json");
    const r = JSON.parse(readFileSync(rel, "utf8"));
    expect(r.folder).toBe(join(catalog, "teaser-editor"));
    expect(existsSync(join(r.kept, "chart.json"))).toBe(true);
    expect(quest(await game(), "core.teaser-editor.install")?.steps.length).toBeGreaterThan(0);

    // The folder it was installed from goes away, as an app built from a branch that was deleted.
    rmSync(join(catalog, "teaser-editor"), { recursive: true, force: true });
    const g = await game();
    expect(g.charts).toEqual({ "teaser-editor": "0.2.0" });
    expect(quest(g, "core.teaser-editor.install")?.steps.length).toBeGreaterThan(0);

    const rm = await post("/api/charts/remove", { id: "teaser-editor" });
    expect(rm.status, JSON.stringify(rm.body)).toBe(200);
    expect(rm.body.quest).toBe("core.teaser-editor.remove");
    expect(quest(await game(), "core.teaser-editor.remove")?.steps.length).toBeGreaterThan(0);
    expect((await post("/api/charts/forget", { id: "teaser-editor" })).status).toBe(200);
    expect(existsSync(rel)).toBe(false);
    expect((await game()).charts).toEqual({});
  }, 40000);
});

describe("every reader of a release's chart goes through releaseFolder", () => {
  const files = (dir: string): string[] => readdirSync(dir).flatMap(f => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : p.endsWith(".mjs") ? [p] : [];
  });
  it("no `<record>.folder` joined with chart.json, flows or a path, outside server/lib/release-folder.mjs", () => {
    const bad: string[] = [];
    for (const f of files(join(ROOT, "server"))) {
      if (f.endsWith("release-folder.mjs")) continue;
      readFileSync(f, "utf8").split("\n").forEach((line, i) => {
        // `c.folder`/`ic.folder` are installedChart's own answer (already resolved); `[x.kept, x.folder]` pairs try both.
        if (/\b(?!c\b|ic\b)\w+\??\.folder\b/.test(line) && /chart\.json|join\(|realpathSync/.test(line) && !/\.kept, \w+\??\.folder\]/.test(line)) bad.push(`${relative(ROOT, f)}:${i + 1}: ${line.trim()}`);
      });
    }
    expect(bad).toEqual([]);
  });
});
