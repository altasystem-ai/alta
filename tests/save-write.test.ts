// The game's save written by several pages (server/save.mjs, client/app/api.ts, saveAnswers): writes at once never fail
// nor lose each other's, a page left open sends only what it changed, and one that failed is sent with the next.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { saveAnswers, type AltaClient } from "../packages/ui-core/src/index";
import { startServer } from "./helpers/server";

describe("the save written by several requests at once", () => {
  it("never fails, and keeps what each one wrote", async () => {
    process.env.ALTA_USER_HOME = mkdtempSync(join(tmpdir(), "alta-save-"));
    process.env.ALTA_SANDBOX = "1";
    const { readSave, updateSave, withChanges } = await import("../server/save.mjs" as any);
    const r = await Promise.allSettled(Array.from({ length: 40 }, (_, i) => updateSave((s: object) => withChanges(s, { answers: { [`answers.a.n${i}`]: "x" } }))));
    expect(r.filter(x => x.status === "rejected")).toEqual([]);
    expect(Object.keys((await readSave()).answers)).toHaveLength(40);
  });
});

describe("a game page left open", () => {
  beforeEach(() => {
    vi.resetModules();
    const store: Record<string, string> = {};
    vi.stubGlobal("sessionStorage", { getItem: () => "test-token", setItem() {} });
    vi.stubGlobal("localStorage", { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } });
    vi.stubGlobal("location", { search: "", pathname: "/" });
    vi.stubGlobal("history", { replaceState() {} });
  });
  afterEach(() => { vi.unstubAllGlobals(); });

  it("says only what it changed: the answers given elsewhere since stay, and a key it takes away goes", async () => {
    const s = await startServer(["--allow-write"]);
    try {
      const real = fetch, h = { "X-Alta-Token": "test-token", "Content-Type": "application/json", Origin: s.base };
      const read = async () => (await real(`${s.base}/api/save`, { headers: h })).json();
      const other = { changeSave: async (b: unknown) => { const r = await real(`${s.base}/api/save/changes`, { method: "POST", headers: h, body: JSON.stringify(b) }); if (!r.ok) throw new Error(String(r.status)); } } as unknown as AltaClient;
      await saveAnswers(other, { "answers.core.name": "Ada", "answers.core.old": "x" });
      vi.stubGlobal("fetch", (p: string, i: RequestInit) => real(s.base + p, { ...i, headers: { ...(i?.headers as object), Origin: s.base } }));
      const api = await import("../client/app/api");
      const page = await api.loadSave();
      await saveAnswers(other, { "answers.setup.mind": "claude" }, ["intro:core.wake"]);
      delete page.answers["answers.core.old"];
      await api.storeSave({ ...page, seen: { "trailer:space": true } });
      expect(await read()).toEqual({ answers: { "answers.core.name": "Ada", "answers.setup.mind": "claude" }, seen: { "intro:core.wake": true, "trailer:space": true } });
      await Promise.all([saveAnswers(other, { "answers.a.one": "1" }), saveAnswers(other, { "answers.a.two": "2" })]);
      expect((await read()).answers).toMatchObject({ "answers.a.one": "1", "answers.a.two": "2" });
    } finally { await s.stop(); }
  }, 30000);

  it("a save that failed is sent with the next one, not kept in the browser for good", async () => {
    const got: any[] = [];
    let down = false;
    vi.stubGlobal("fetch", async (_p: string, i: RequestInit = {}) => { if (down) throw new TypeError("fetch failed"); if (i.method === "POST") got.push(JSON.parse(String(i.body))); return { ok: true, json: async () => ({}) }; });
    const api = await import("../client/app/api"), save = await api.loadSave();
    save.answers = { one: "1" }; await api.storeSave(save);
    down = true; save.answers.two = "2"; await api.storeSave(save);
    down = false; save.answers.three = "3"; await api.storeSave(save);
    expect(got).toEqual([{ answers: { one: "1" } }, { answers: { two: "2", three: "3" } }]);
  });
});
