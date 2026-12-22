// What the left bar says of the Mac app's updates (src/chrome/update.ts): the state read from the server, the pace of
// the reads, and the words of each failure.
import { describe, expect, it } from "vitest";
import { errorKey, mb, percent, pollEvery, pressUpdate, problemKey, readUpdate, type Update } from "../src/chrome/update";
import { TABLES } from "../src/i18n/strings";

const state = (more: Partial<Update> = {}): Update => ({
  state: "idle", current: "0.2.6", releases: "https://github.com/altasystem-ai/alta/releases", checkedAt: null, latest: null,
  progress: null, error: null, canInstall: false, installProblem: null, ...more,
});
const answer = (status: number, body: unknown): typeof fetch => (async () => new Response(JSON.stringify(body), { status })) as typeof fetch;

describe("the updates in the left bar", () => {
  it("shows nothing without a server, when the route is missing, or when updates are off", async () => {
    expect(await readUpdate(undefined, answer(200, state()))).toBeNull();
    expect(await readUpdate("t", answer(404, { error: "not in this version" }))).toBeNull();
    expect(await readUpdate("t", answer(200, state({ state: "off" })))).toBeNull();
    expect((await readUpdate("t", answer(200, state({ state: "available" }))))?.state).toBe("available");
  });

  it("sends a press with the token, as JSON", async () => {
    let seen: { url: string; init?: RequestInit } | null = null;
    const f = (async (url: string, init?: RequestInit) => { seen = { url, init }; return new Response(JSON.stringify(state({ state: "downloading" }))); }) as unknown as typeof fetch;
    expect((await pressUpdate("tok", "download", f))?.state).toBe("downloading");
    expect(seen!.url).toBe("/api/update/download");
    expect(seen!.init?.method).toBe("POST");
    expect((seen!.init?.headers as Record<string, string>)["X-Alta-Token"]).toBe("tok");
    expect(await pressUpdate("tok", "install", answer(409, { error: "no update is ready" }))).toBeNull();
  });

  it("reads often while something moves, rarely otherwise", () => {
    expect(pollEvery(state({ state: "downloading" }))).toBe(1000);
    expect(pollEvery(state({ state: "available" }))).toBe(60_000);
    expect(pollEvery(null)).toBe(60_000);
  });

  it("counts the download", () => {
    expect(percent(state({ progress: { received: 50, total: 200 } }))).toBe(25);
    expect(percent(state())).toBe(0);
    expect(mb(262_400_000)).toBe("262");
  });

  it("has words for every failure and every reason the app cannot replace itself, in both languages", () => {
    for (const code of ["network", "rate-limited", "size", "digest", "unpack", "verify", "no-quit", "anything"]) {
      expect(TABLES.en[errorKey(code)]).toBeTruthy();
      expect(TABLES.fr[errorKey(code)]).toBeTruthy();
    }
    expect(errorKey("no-quit")).toBe("update.error.quit");
    for (const code of ["read-only", "translocated", "not-in-app", "no-app", null]) expect(TABLES.fr[problemKey(code)]).toBeTruthy();
  });
});
