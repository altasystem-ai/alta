// What a catalog shows of a chart before it is added (RFC 0019, core/charts/listing.ts) and GET /api/charts/file,
// which serves only a chart's icon or one of its declared previews, inside its folder, with the token.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { listingOf, servedFiles } from "../core/charts/listing";
import { withAsked } from "../core/charts/asked";
import { holds } from "../core/charts/values";
import { startServer, ROOT, type Running } from "./helpers/server";
import { chartAt } from "./helpers/charts";

const chart = (id: string) => chartAt(join(ROOT, "modules", id, "chart.json"));
const mac = (memory: number) => ({ os: "macos", arch: "arm64", mode: "local", has: ["audio"], machine: { memory, disk: 500e9, cpu: 8 } }) as never;

describe("listingOf", () => {
  it("reads the card of a module chart", () => {
    const l = listingOf(chart("briefing"));
    expect(l.listed).toBe(true);
    expect(l.icon).toBe("assets/icon.png");
    expect(l.categories).toContain("assistant");
    expect(l.why?.en).toBeTruthy();
    expect(l.why?.fr).toBeTruthy();
    expect(l.off).toBeUndefined();
  });

  it("a service of one answer only keeps it: the preview names those of the voice picked, none with the local one", () => {
    const { services } = listingOf(withAsked(chart("ideation"))) as any;
    const online = (audio: string) => services.filter((s: any) => holds(s.when, { audio })).map((s: any) => s.name);
    expect(online("local").join()).not.toMatch(/OpenAI|ElevenLabs/);
    expect(online("openai").join()).toMatch(/OpenAI/);
    expect(online("elevenlabs").join()).toMatch(/ElevenLabs/);
  });

  it("names the service a sign-in opens, found by its hosts when its id and tool differ", () => {
    expect(listingOf(chart("remarkable")).signins[0]).toMatchObject({ id: "remarkable", tool: "rmapi", service: "reMarkable" });
  });
  it("says why this machine cannot take it", () => {
    const voice = chart("local-voice");
    expect(listingOf(voice, mac(8 * 2 ** 30)).off?.en).toMatch(/16 GB/);
    expect(listingOf(voice, mac(32 * 2 ** 30)).off).toBeUndefined();
    expect(listingOf(voice, { os: "macos", arch: "arm64", mode: "local", has: [] } as never).off).toEqual({ en: "Needs sound.", fr: "Demande le son." });
    expect(listingOf(voice, { os: "linux", arch: "x64", mode: "local", has: [] } as never).off).toEqual({ en: "Runs on macOS only.", fr: "Tourne sur macOS seulement." });
  });

  it("lists an announced chart without a category, and not a chart that only comes with another", () => {
    expect(listingOf({ status: "soon", icon: "i.png" }).listed).toBe(true);
    expect(listingOf({}).listed).toBe(false);
  });

  it("serves the icon and the previews only", () => {
    const c = { icon: "assets/icon.png", previews: [{ file: "previews/a.webp", caption: { en: "A", fr: "A" } }, { file: "run.sh", caption: { en: "x", fr: "x" } }] };
    expect(servedFiles(c)).toEqual(["assets/icon.png", "previews/a.webp"]);
    // One picture per language (RFC 0060): both are served.
    expect(servedFiles({ previews: [{ file: { en: "previews/a.en.webp", fr: "previews/a.fr.webp" }, caption: { en: "A", fr: "A" } }] }).sort()).toEqual(["previews/a.en.webp", "previews/a.fr.webp"]);
  });
});

let srv: Running;
let home = "";
beforeAll(async () => {
  home = mkdtempSync(join(tmpdir(), "alta-chart-file-test-"));
  srv = await startServer([], { ALTA_USER_HOME: home });
}, 20000);
afterAll(async () => { await srv?.stop(); rmSync(home, { recursive: true, force: true }); });

describe("what goes online, with the needs", () => {
  it("adds the service of the provider a need goes with on this machine", async () => {
    const { REF_HOSTS } = await import("../core/platform/platform");
    const mac8 = { ...REF_HOSTS.local, machine: { memory: 8 * 2 ** 30, disk: 200 * 2 ** 30 } } as never;
    const c = { needs: { speech: { optional: true, prefer: ["qwen3-tts", "openai-speech"] } }, external: { services: [{ id: "wttr", name: "wttr.in" }] } };
    expect(listingOf(c, mac8).services.map(s => s.name)).toEqual(["wttr.in"]);
    expect(listingOf(c, mac8, { connected: ["openai"] }).services).toEqual([{ id: "wttr", name: "wttr.in" }, { id: "openai-speech", name: "OpenAI API", account: "paid" }]);
  });
  it("names each site a bound browser goes to", async () => {
    const { REF_HOSTS } = await import("../core/platform/platform");
    const c = { needs: { browser: { optional: true, sites: ["www.facebook.com", "x.com"] } } };
    expect(listingOf(c, REF_HOSTS.local as never).services.map(s => s.name)).toEqual(["www.facebook.com", "x.com"]);
  });
});

describe("/api/charts/file", () => {
  const H = { "X-Alta-Token": "test-token" };
  const get = (p: string, headers: Record<string, string> = H) => fetch(srv.base + p, { headers });

  it("refuses a request without the token", async () => {
    expect((await get("/api/charts/file?id=briefing&file=assets/icon.png", {})).status).toBe(403);
  });

  it("serves the icon of a chart", async () => {
    const r = await get("/api/charts/file?id=briefing&file=assets/icon.png");
    expect(r.status).toBe(200);
    expect(r.headers.get("content-type")).toBe("image/png");
    expect(Buffer.from(await r.arrayBuffer()).subarray(1, 4).toString()).toBe("PNG");
  });

  it("serves nothing else", async () => {
    for (const q of ["id=briefing&file=chart.json", "id=briefing&file=../google/assets/icon.png", "id=nope&file=assets/icon.png", "id=briefing&file=%2Fetc%2Fpasswd"])
      expect((await get(`/api/charts/file?${q}`)).status).toBe(404);
  });

  it("gives each catalog row its listing", async () => {
    const r = await (await get("/api/charts")).json();
    const b = r.charts.find((c: { id: string }) => c.id === "briefing");
    expect(b).toMatchObject({ status: "ready", listed: true, icon: "assets/icon.png" });
    expect(Array.isArray(b.comesWith)).toBe(true);
  });
});
