// The apps for Alta OS in the page (rfcs/0017): the list the server gives, the address of an app's frame, and the
// closed list of messages an app's frame may send.
import { describe, expect, it } from "vitest";
import { frameSrc, loadApps, openHash, readMessage, toApp, type App } from "../src/apps/apps";

const world: App = {
  id: "alta.world", name: { en: "Alta World", fr: "Alta World" }, summary: { en: "A game.", fr: "Un jeu." }, version: "0.1.0",
  nav: [{ id: "world", label: { en: "World", fr: "Monde" }, path: "#" }], register: "familiar", href: "/apps/alta.world/",
};
const company: App = { ...world, id: "alta.company", register: "impersonal", href: "/apps/alta.company/",
  nav: [{ id: "tasks", label: { en: "Tasks", fr: "Tâches" }, path: "#tasks" }, { id: "notes", label: { en: "Notes", fr: "Notes" }, path: "#notes" }] };

describe("the apps of the server", () => {
  it("are read from GET /api/apps with the token, and none without a server", async () => {
    const calls: [string, RequestInit | undefined][] = [];
    const f = (async (u: string, i?: RequestInit) => { calls.push([u, i]); return new Response(JSON.stringify({ apps: [world] }), { status: 200 }); }) as typeof fetch;
    expect(await loadApps("tok", f)).toEqual([world]);
    expect(calls[0][0]).toBe("/api/apps");
    expect((calls[0][1]?.headers as Record<string, string>)["X-Alta-Token"]).toBe("tok");
    expect(await loadApps(undefined, f)).toEqual([]);
    const down = (async () => new Response("", { status: 404 })) as typeof fetch;
    expect(await loadApps("tok", down)).toEqual([]);
  });
});

describe("an app's frame", () => {
  it("opens the app's page with the token, the language and the look, then the entry's hash", () => {
    expect(frameSrc(world, { token: "tok", lang: "fr", theme: "dark" })).toBe("/apps/alta.world/?t=tok&lang=fr&theme=dark");
    expect(frameSrc(company, { token: "tok", lang: "en", theme: "light", nav: "notes" })).toBe("/apps/alta.company/?t=tok&lang=en&theme=light#notes");
    expect(frameSrc(company, { lang: "en", theme: "light" })).toBe("/apps/alta.company/?lang=en&theme=light#tasks");
  });
  it("reads only the closed list of messages", () => {
    expect(readMessage({ alta: "app/0.1", type: "open", page: "system" })).toEqual({ type: "open", page: "system" });
    expect(readMessage({ alta: "app/0.1", type: "open", page: "flows", at: "voice-tasks/graph" })).toEqual({ type: "open", page: "flows", at: "voice-tasks/graph" });
    expect(readMessage({ alta: "app/0.1", type: "nav", id: "notes" })).toEqual({ type: "nav", id: "notes" });
    for (const bad of [null, "x", { type: "open", page: "system" }, { alta: "app/0.2", type: "nav", id: "a" }, { alta: "app/0.1", type: "open", page: "settings" },
      { alta: "app/0.1", type: "open", page: "setup", at: "../../x y" }, { alta: "app/0.1", type: "run", id: "a" }, { alta: "app/0.1", type: "nav", id: "Bad" }])
      expect(readMessage(bad), JSON.stringify(bad)).toBeUndefined();
    expect(openHash({ type: "open", page: "setup", at: "alta-os/part-base" })).toBe("#setup/alta-os/part-base");
    expect(toApp({ type: "lang", lang: "fr" })).toEqual({ alta: "app/0.1", type: "lang", lang: "fr" });
  });
});

describe("the Apps page", () => {
  it("shows Alta World and Alta Company as coming, each with its docs in both languages", async () => {
    const { COMING, guideUrl, SPEC_URL } = await import("../src/apps/AppsPage");
    expect(COMING.map(c => c.id)).toEqual(["alta.world", "alta.company"]);
    for (const c of COMING) for (const lang of ["en", "fr"] as const) expect(c.docs[lang]).toMatch(/^https:\/\/docs\.altasystem\.ai\/(world|company)\//);
    expect(guideUrl("en")).toBe("https://docs.altasystem.ai/start/alta-os#apps");
    expect(guideUrl("fr")).toBe("https://docs.altasystem.ai/fr/start/alta-os#apps");
    expect(SPEC_URL).toBe("https://docs.altasystem.ai/reference/advanced/specs/alta-app-0.1");
  });
});

describe("the Flows page with no flow", () => {
  it("links the guide to ship flows in a chart, in both languages, and the format", async () => {
    const { guideUrl, SPEC_URL } = await import("../src/flows/FlowsEmpty");
    expect(guideUrl("en")).toBe("https://docs.altasystem.ai/charts/guides/ship-flows");
    expect(guideUrl("fr")).toBe("https://docs.altasystem.ai/fr/charts/guides/ship-flows");
    expect(SPEC_URL).toBe("https://docs.altasystem.ai/reference/advanced/specs/alta-flow-0.1");
  });
});
