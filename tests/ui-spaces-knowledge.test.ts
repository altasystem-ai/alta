// The owner's gestures on what a space knows (@altasystem/ui-core knowledgeSource): each call is the route of
// alta-knowledge-0.1 §9 with the token, a block key of a chart goes as two parts of the path, a lost race is the
// server's own words (409 StaleRev), what waits for a block is GET /api/flows's `asking` rows of the space with
// `block`; the demo refuses every gesture.
import { describe, expect, it } from "vitest";
import { AltaError, blockPath, heldRows, knowledgeSourceOver, type Transport } from "../packages/ui-core/src/index";
import { knowledgeDemo } from "../packages/ui-core/src/testing/fake-client";

function fake(answer: (path: string, method: string, body: unknown) => { status: number; json: unknown }) {
  const calls: { path: string; method: string; body: unknown; token?: string }[] = [];
  const transport: Transport = async (path, init) => {
    const body = init.body ? JSON.parse(init.body) : undefined;
    calls.push({ path, method: init.method, body, token: init.headers["X-Alta-Token"] });
    return answer(path, init.method, body);
  };
  const put: { path: string; size: number }[] = [];
  const source = knowledgeSourceOver(transport, { token: () => "tok" }, {
    put: async (path, b) => { put.push({ path, size: b.size }); return { id: "d-20261214-file01" }; },
    get: async () => new Blob(["x"]),
  });
  return { calls, put, source };
}

describe("knowledgeSource", () => {
  it("calls each route with the token", async () => {
    const { calls, put, source } = fake((path, method) => ({
      status: method === "POST" && path === "/api/spaces/bakery/documents" ? 201 : 200,
      json: path.includes("/profile/") ? { block: { key: "offer", rev: 2 } } : path === "/api/spaces/bakery/documents" ? { id: "d-20261214-note01" }
        : path.endsWith("/remove") ? {} : path.startsWith("/api/spaces/bakery/documents/") ? { document: { ok: true, header: { id: "d-20261214-note01" }, status: "current", body: "b" } }
        : path === "/api/flows" ? { asking: [] } : {},
    }));
    expect((await source.gesture("bakery", "offer", { do: "confirm", rev: 1 })).rev).toBe(2);
    await source.gesture("bakery", "marketing/channels", { do: "write", rev: 0, text: "Instagram." });
    expect(await source.note("bakery", { title: "Note", body: "Text", about: [] })).toBe("d-20261214-note01");
    const d = await source.documentGesture("bakery", "d-20261214-note01", "confirm");
    expect(d).toEqual({ header: { id: "d-20261214-note01" }, status: "current", body: "b" });
    expect(await source.file("bakery", { name: "price list.pdf", bytes: new Blob(["abc"]), title: "Prices", note: "2026" })).toBe("d-20261214-file01");
    expect(await source.held("bakery")).toEqual([]);
    expect(calls.map(c => `${c.method} ${c.path} ${JSON.stringify(c.body ?? null)} ${c.token}`)).toEqual([
      'POST /api/spaces/bakery/profile/offer {"do":"confirm","rev":1} tok',
      'POST /api/spaces/bakery/profile/marketing/channels {"do":"write","rev":0,"text":"Instagram."} tok',
      'POST /api/spaces/bakery/documents {"kind":"owner.note","title":"Note","body":"Text"} tok',
      'POST /api/spaces/bakery/documents/d-20261214-note01 {"do":"confirm"} tok',
      "GET /api/flows null tok",
    ]);
    expect(put).toEqual([{ path: "/api/spaces/bakery/files/price%20list.pdf?title=Prices&note=2026", size: 3 }]);
    expect(blockPath("marketing/channels")).toBe("marketing/channels");
  });

  it("a lost race is the server's refusal, as written", async () => {
    const { source } = fake(() => ({ status: 409, json: { error: "the block changed since it was shown (the block is at rev 3): look at it again", reason: "StaleRev", block: {} } }));
    const e = await source.gesture("bakery", "offer", { do: "write", rev: 2, text: "x" }).catch(x => x);
    expect(e).toBeInstanceOf(AltaError);
    expect(e).toMatchObject({ status: 409, reason: "StaleRev", code: "the block changed since it was shown (the block is at rev 3): look at it again" });
  });

  it("what waits for a block: the asking rows of the space with a block, as the server gives them", async () => {
    const asking = [
      { run: "r1", flow: "f", flowTitle: { en: "F" }, key: "k", step: "s", title: { en: "S" }, block: "offer", space: "bakery", since: "1" },
      { run: "r2", flow: "f", flowTitle: { en: "F" }, key: "k", step: "s", title: { en: "S" }, ask: "review", space: "bakery", since: "2" },
      { run: "r3", flow: "f", flowTitle: { en: "F" }, key: "k", step: "s", title: { en: "S" }, block: "offer", space: "atelier", since: "3" },
    ];
    expect(heldRows(asking, "bakery").map(r => r.run)).toEqual(["r1"]);
    const { source } = fake(() => ({ status: 200, json: { asking } }));
    expect((await source.held("bakery")).map(r => r.run)).toEqual(["r1"]);
    // A server without the flows' routes: nothing waits.
    const { source: none } = fake(() => ({ status: 404, json: { error: "not found" } }));
    expect(await none.held("bakery")).toEqual([]);
  });

  it("the demo refuses every gesture", async () => {
    const k = knowledgeDemo();
    for (const p of [k.gesture("bakery", "offer", { do: "confirm", rev: 1 }), k.note("bakery", { title: "x", body: "y" }), k.documentGesture("bakery", "d-20261214-k3p9qa", "remove")]) {
      await expect(p).rejects.toMatchObject({ status: 403, code: "turned off" });
    }
    expect(Array.isArray(await k.held("bakery"))).toBe(true);
  });
});
