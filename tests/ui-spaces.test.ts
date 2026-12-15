// The client of the pages of spaces (@altasystem/ui-core spacesSource): each call is the route its standard gives,
// with the token, and a refusal is the server's own words (AltaError: its `error`, its problems, its reason).
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { AltaError, spacesSourceOver, type Transport } from "../packages/ui-core/src/index";

const QUEUE = JSON.parse(readFileSync(join(__dirname, "../examples/decisions/decisions.json"), "utf8"));

function fake(answer: (path: string, method: string, body: unknown) => { status: number; json: unknown }) {
  const calls: { path: string; method: string; body: unknown; token?: string }[] = [];
  const transport: Transport = async (path, init) => {
    const body = init.body ? JSON.parse(init.body) : undefined;
    calls.push({ path, method: init.method, body, token: init.headers["X-Alta-Token"] });
    return answer(path, init.method, body);
  };
  return { calls, source: spacesSourceOver(transport, { token: () => "tok" }) };
}
const space = { id: "atelier", title: "Atelier", createdAt: "2026-12-14T10:00:00Z" };

describe("spacesSource", () => {
  it("calls each route with the token", async () => {
    const { calls, source } = fake(path => ({
      status: path === "/api/spaces" ? 201 : 200,
      json: path.endsWith("/remove/plan") ? { plan: { digest: "d" } } : path.endsWith("/remove") ? { removed: { id: "atelier", archived: [], agreementsEnded: 0 } }
        : path.startsWith("/api/spaces/atelier/documents?") ? { rows: [] } : path.startsWith("/api/decisions") ? QUEUE : { space },
    }));
    await source.add("atelier", "Atelier");
    await source.rename("atelier", "Atelier Nord");
    await source.talk("atelier", { id: "main", title: "Atelier", provider: "telegram", for: "all" });
    await source.channel("atelier", "telegram", { uses: ["talk", "read"], layout: "per-person" });
    expect((await source.removePlan("atelier")).digest).toBe("d");
    await source.remove("atelier", "d");
    await source.documents("atelier", { q: "brunch box", kind: "team-lead.weekly-report" });
    await source.threads("atelier", { state: "waiting", n: 10 });
    await source.thread("th-k3v9q2m7x1pa");
    await source.decisions("atelier");
    await source.decisions();
    await source.profile("atelier");
    await source.document("atelier", "d-20261214-k3p9qa");
    await source.system();
    expect(calls.map(c => `${c.method} ${c.path}`)).toEqual([
      "POST /api/spaces", "POST /api/spaces/atelier/title", "POST /api/spaces/atelier/talk", "POST /api/spaces/atelier/channels/telegram", "POST /api/spaces/atelier/remove/plan", "POST /api/spaces/atelier/remove",
      "GET /api/spaces/atelier/documents?q=brunch%20box&kind=team-lead.weekly-report", "GET /api/threads?space=atelier&state=waiting&n=10", "GET /api/threads/th-k3v9q2m7x1pa",
      "GET /api/decisions?space=atelier", "GET /api/decisions", "GET /api/spaces/atelier/profile", "GET /api/spaces/atelier/documents/d-20261214-k3p9qa", "GET /api/system",
    ]);
    expect(calls.slice(0, 6).map(c => c.body)).toEqual([
      { id: "atelier", title: "Atelier" }, { title: "Atelier Nord" }, { id: "main", title: "Atelier", provider: "telegram", for: "all" },
      { uses: ["talk", "read"], layout: "per-person" }, {}, { digest: "d" },
    ]);
    expect(calls.every(c => c.token === "tok")).toBe(true);
    expect(source.mode()).toBe("live");
  });
  it("says a refusal as the server wrote it; the queue before its first build is null", async () => {
    const { source } = fake(path => (path === "/api/decisions"
      ? { status: 404, json: { error: "no queue yet", reason: "NoQueue" } }
      : { status: 409, json: { error: "the space atelier exists", reason: "SpaceExists" } }));
    await expect(source.add("atelier", "Atelier")).rejects.toMatchObject({ status: 409, code: "the space atelier exists", reason: "SpaceExists" });
    await expect(source.add("atelier", "Atelier")).rejects.toBeInstanceOf(AltaError);
    expect(await source.decisions()).toBeNull();
  });
  it("reads the queue only as its standard writes it: one without waiting is refused as bad-queue, never handed to a page", async () => {
    const { waiting, ...old } = QUEUE;
    expect(waiting).toBeDefined();
    const { source } = fake(() => ({ status: 200, json: old }));
    await expect(source.decisions()).rejects.toMatchObject({ code: "bad-queue", problems: [expect.stringContaining("waiting")] });
    const ok = fake(() => ({ status: 200, json: QUEUE }));
    expect((await ok.source.decisions())?.waiting).toEqual(QUEUE.waiting);
  });
});
