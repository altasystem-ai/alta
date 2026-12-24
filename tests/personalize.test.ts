// A chart is personalised in a conversation once it is installed (RFC 0056, alta-chart §9a): the format and its rule, the
// consent, the sentence each automation starts with; then, on the fake OpenClaw through the server's own code, the
// conversation that opens once when the chart is Ready (the opening text never shown as the owner's), a first turn that
// fails and is asked again, the file the owner reads and changes, and what is left of it once the chart is forgotten.
// In a temporary home with ALTA_SANDBOX=1.
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { calls, launchServer, sandboxEnv } from "./helpers/server";
import { checkChart, chartProblems, type Chart } from "../core/charts/chart";
import { listingOf } from "../core/charts/listing";
import { installPlan, planConsent } from "../core/charts/plan";
import { firstLines, MAX_ABOUT, openingContext, preferencesPath } from "../core/charts/personalize";
import { OPENING_TEXT } from "../core/sessions/goal";
import { readChartFolder } from "../packages/sdk/src/node";

const ROOT = join(import.meta.dirname, "..");
const EXAMPLE = join(ROOT, "examples/chart-module/reading-digest");
const CHART = (): any => JSON.parse(readFileSync(join(EXAMPLE, "chart.json"), "utf8"));
const edit = (f: (d: any) => void): any => { const d = CHART(); f(d); return d; };
const env = sandboxEnv(undefined, { ALTA_CHARTS: join(ROOT, "examples/chart-module") });
Object.assign(process.env, env);
const HOME = realpathSync(env.ALTA_USER_HOME);
const FILE = join(HOME, preferencesPath("reading-digest"));
const mac = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "terminal", "audio", "keychain"] };

describe("the format", () => {
  const fields = (c: Chart, files?: Record<string, any>) => chartProblems(c, files ? { files } : {}).filter(p => p.rule === "chart.personalize").map(p => p.field);

  it("the example passes, and the catalog says it is personalised", () => {
    expect(checkChart(CHART(), { files: readChartFolder(EXAMPLE), folder: "reading-digest" } as never)).toEqual([]);
    expect(listingOf(CHART()).personalized).toBe(true);
    expect(listingOf(edit(d => { delete d.personalize; }))).not.toHaveProperty("personalized");
  });

  it("names a .md file of the chart, neither empty nor too long, and an agent that can write a file and run a command", () => {
    const files = (text: string) => ({ ...readChartFolder(EXAMPLE), "personalize/about.md": { size: text.length, text } });
    expect(fields(CHART(), files("Ask."))).toEqual([]);
    expect(fields(CHART(), files(" \n"))).toEqual(["personalize.about"]);
    expect(fields(CHART(), files("x".repeat(MAX_ABOUT + 1)))).toEqual(["personalize.about"]);
    expect(fields(edit(d => { d.personalize = { about: "about.txt" }; }))).toEqual(["personalize.about"]);
    expect(fields(edit(d => { d.personalize = "about.md"; }))).toEqual(["personalize"]);
    expect(fields(edit(d => { d.personalize.agent = "nobody"; }))).toEqual(["personalize.agent"]);
    const own = (allow: string[]) => edit(d => { d.personalize.agent = "reader"; d.agents = [{ id: "reader", permissions: { tools: { allow } } }]; });
    expect(fields(own(["fs.read", "fs.write", "shell.run"]))).toEqual([]);
    expect(fields(own(["fs.read", "fs.write"]))).toEqual(["personalize.agent"]);
    const rules = (c: any, e = {}) => chartProblems(c, e).map(p => `${p.rule} ${p.field}`);
    expect(rules(edit(d => { d.personalize.questions = []; }))).toContain("chart.unknown-key personalize.questions");
    expect(rules(edit(d => { d.personalize.about = "gone.md"; }), { files: readChartFolder(EXAMPLE) })).toContain("chart.path personalize.about");
    expect(rules(edit(d => { d.personalize.about = "../about.md"; }))).toContain("chart.path personalize.about");
  });

  it("the consent says a conversation follows; no step of the plan waits for it", () => {
    const c = planConsent(CHART(), { values: {} } as never) as any;
    expect(c.personalize.en[0]).toContain("opens a conversation");
    expect(c.text.fr).toContain("ouvre une conversation");
    const without = edit(d => { delete d.personalize; });
    expect((planConsent(without, { values: {} } as never) as any).personalize).toEqual({ en: [], fr: [] });
    const steps = (x: any) => (installPlan(x, { values: {} } as never) as any).install.steps.map((s: any) => s.id);
    expect(steps(CHART())).toEqual(steps(without));
  });

  it("the agent is told what the author wrote, the two commands, the language, and what is kept already", () => {
    const a = { chart: "reading-digest", title: "Reading digest", about: "Ask what they read.", language: "French" };
    expect(openingContext(a)).toMatch(/Ask what they read\.[^]*`alta-output show reading-digest`[^]*`alta-output save reading-digest`[^]*in French[^]*Nothing is kept yet/);
    expect(openingContext({ ...a, space: "work", preferences: "No sport." })).toMatch(/save reading-digest --space work`[^]*What is kept now:\n\nNo sport\./);
  });

  it("before the message of an automation: how to make its edition, else to read the preferences, else nothing", () => {
    const c = CHART(), au = c.automations[0];
    expect(firstLines(c, au, FILE)).toMatch(/`alta-output start reading-digest daily`[^]*`alta-output make reading-digest daily`/);
    expect(firstLines(c, au, FILE, "work")).toContain("make reading-digest daily --space work`");
    expect(firstLines(c, {}, FILE)).toContain(`read ${FILE}`);
    expect(firstLines({ id: "x" }, {}, FILE)).toBe("");
  });
});

describe("one installed on the fake runtime", () => {
  let R: any, RT: any, P: any, PZ: any, S: any;
  const RELEASE = join(HOME, ".local/state/alta/spaces/default/charts/reading-digest/release.json");
  const releaseFile = () => [RELEASE, join(HOME, ".local/state/alta/charts/reading-digest/release.json")].find(existsSync)!;
  const until = async (ok: () => boolean) => { const end = Date.now() + 10000; while (!ok()) { if (Date.now() > end) throw new Error("not in time"); await new Promise(r => setTimeout(r, 20)); } };
  const marks = () => { try { return JSON.parse(readFileSync(join(HOME, ".local/state/alta/personalize.json"), "utf8")); } catch { return {}; } };
  const mark = (): any => Object.values(marks())[0];
  const mine = async () => (await S.sessions.list({ space: "default" })).sessions.filter((s: any) => s.title === "Reading digest");

  beforeAll(async () => {
    mkdirSync(join(HOME, ".config/alta"), { recursive: true });
    writeFileSync(join(HOME, ".config/alta/system.toml"), `target = "m-test01"\nlanguage = "English"\n`);
    R = await import("../server/lib/releases.mjs" as any);
    RT = await import("../server/runtimes/index.mjs" as any);
    P = await import("../server/runtimes/render-input.mjs" as any);
    PZ = await import("../server/charts/personalize.mjs" as any);
    S = await import("../server/sessions/index.mjs" as any);
    await R.consent({ id: "reading-digest" }, mac).catch((e: any) => { throw new Error(JSON.stringify(e.body ?? e.message)); });
    await R.answer({ id: "reading-digest", value: "at", answer: "18:00" }, mac).catch(() => {});
  }, 60000);

  it("its automation starts by asking Alta what to make", async () => {
    const d = P.madeAutomation({ chart: "reading-digest", key: "reading-digest" });
    expect(d.error).toBeUndefined();
    expect(d).toMatchObject({ agent: "main" });
    expect(d.text.startsWith("Before anything else, run `alta-output start reading-digest daily`")).toBe(true);
    expect(d.text).toContain("Make the reading digest of the day");
  });

  it("opens nothing while the chart is not Ready", async () => {
    await PZ.openWaiting();
    expect(marks()).toEqual({});
    expect(await mine()).toEqual([]);
  });

  it("once Ready, the agent speaks first; the opening text is never shown; it opens once", async () => {
    const d = P.madeAutomation({ chart: "reading-digest", key: "reading-digest" });
    const w = await RT.call("openclaw", "automation.write", { key: "reading-digest", owner: d.owner, agent: "main", title: d.title, when: d.when, text: d.text, deliver: false }, "apply");
    expect(w.error).toBeUndefined();
    await RT.call("openclaw", "automation.set", { key: "reading-digest", state: "on", on: true, enabled: true }, "apply");
    await PZ.openWaiting();
    await until(() => mark()?.ok === true);
    const [row] = await mine();
    expect(row.agent.agent).toBe("main");
    const seen = await S.sessions.get(row.id);
    expect(seen.items.map((i: any) => i.kind)).not.toContain("owner");
    expect(seen.items.some((i: any) => i.kind === "agent" && i.text)).toBe(true);
    await PZ.openWaiting();
    await PZ.openWaiting();
    expect(await mine()).toHaveLength(1);
    // A page that asks for it is given that one.
    expect((await PZ.conversation("reading-digest")).session).toEqual({ id: row.id, space: "default" });
    // Read back from the runtime by another server: still neither the opening text nor the context.
    await S.sessions.closeAll();
    const again = await S.sessions.get(row.id);
    expect(JSON.stringify(again)).not.toContain(OPENING_TEXT);
    expect(JSON.stringify(again.items)).not.toContain("is installed on this machine");
    // With a later text of the owner, the agent is told what is kept, read on the disk; no other session is.
    expect(await PZ.reminder(row.id)).toMatch(/^Nothing is kept yet for Reading digest[^]*alta-output save reading-digest/);
    await PZ.writePreferences("reading-digest", undefined, "No sport.");
    expect(await PZ.reminder(row.id)).toMatch(/last saved at 20/);
    await PZ.writePreferences("reading-digest", undefined, null);
    expect(await PZ.reminder("other")).toBeUndefined();
    await S.sessions.send(row.id, "More science.");
    let told = await S.sessions.get(row.id);
    for (const end = Date.now() + 10000; told.session.state && Date.now() < end; told = await S.sessions.get(row.id)) await new Promise(r => setTimeout(r, 20));
    expect(told.items.filter((i: any) => i.kind === "owner").map((i: any) => i.text)).toEqual(["More science."]);
    // Nothing of it in an argv.
    expect(JSON.stringify(calls(HOME))).not.toContain("is installed on this machine");
  });

  it("a first turn that failed is asked again, in the same conversation", async () => {
    const file = join(HOME, ".local/state/alta/personalize.json"), all = marks(), key = Object.keys(all)[0], session = all[key].session;
    writeFileSync(file, JSON.stringify({ [key]: { ...all[key], ok: false, tries: 1, at: new Date().toISOString() } }));
    await PZ.openWaiting();
    expect(mark().tries).toBe(1);   // too soon
    writeFileSync(file, JSON.stringify({ [key]: { ...all[key], ok: false, tries: 1, at: "2026-12-20T08:00:00Z" } }));
    await PZ.openWaiting();
    await until(() => mark().ok === true);
    expect(mark()).toMatchObject({ session, tries: 2 });
    writeFileSync(file, JSON.stringify({ [key]: { ...all[key], ok: false, tries: 5, at: "2026-12-20T08:00:00Z" } }));
    await PZ.openWaiting();
    expect(mark().ok).toBe(false);   // enough: the page's button still opens it
    await PZ.conversation("reading-digest");
    await until(() => mark().ok === true);
    expect(await mine()).toHaveLength(1);
  });

  it("the owner closed it: asked for again, another opens", async () => {
    const [row] = await mine();
    await S.sessions.close(row.id);
    const { session } = await PZ.conversation("reading-digest");
    expect(session.id).not.toBe(row.id);
    await until(() => mark().ok === true);
  });

  it("the server gives what is kept and writes the words, never the choices; a chart that is not personalised has none", async () => {
    await S.sessions.closeAll();
    const srv = await launchServer(["--allow-install"], { env, home: HOME });
    const call = async (method: string, path: string, body?: unknown) => {
      const r = await fetch(srv.base + path, { method, headers: { "X-Alta-Token": "test-token", ...(body ? { Origin: srv.base, "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
      return { status: r.status, body: await r.json() as any };
    };
    try {
      const at = "/api/charts/preferences";
      const first = (await call("GET", `${at}?id=reading-digest`)).body;
      expect(first).toMatchObject({ text: "", saved: false, editions: [{ id: "daily", title: "Reading digest", yours: false, renderings: ["message"] }] });
      expect(first.editions[0].sections.map((x: any) => x.id)).toEqual(["reads", "idea"]);
      expect((await call("POST", at, { id: "reading-digest", text: "No sport.\n" })).body).toMatchObject({ text: "No sport.", path: "~/.local/share/alta/preferences/reading-digest.md" });
      expect(readFileSync(FILE, "utf8")).toBe("No sport.\n");
      expect((await call("POST", at, { id: "reading-digest", text: "x".repeat(9000) })).status).toBe(400);
      const head = '---\n{"editions": {"daily": {"sections": ["idea", {"id": "reads", "max": 2}]}}}\n---';
      writeFileSync(FILE, `${head}\nNo sport.\n`);
      const kept = (await call("POST", at, { id: "reading-digest", text: "More science." })).body;
      expect(kept).toMatchObject({ text: "More science.", saved: true, editions: [{ yours: true }] });
      expect(kept.editions[0].sections.map((x: any) => x.id)).toEqual(["idea", "reads"]);
      expect(readFileSync(FILE, "utf8")).toBe(`${head}\nMore science.\n`);
      expect((await call("POST", at, { id: "reading-digest", text: null })).body).toMatchObject({ text: "", saved: false });
      expect(existsSync(FILE)).toBe(false);
      expect((await call("GET", `${at}?id=connector`)).status).toBe(404);
      // Without --allow-ask nothing is said to an agent.
      expect((await call("POST", "/api/charts/personalize", { id: "reading-digest" })).status).toBe(403);
    } finally { await srv.stop(); }
  });

  it("forgotten, its file goes to the archive, and a new install asks again", async () => {
    await PZ.writePreferences("reading-digest", undefined, "No sport.");
    const f = releaseFile();
    writeFileSync(f, JSON.stringify({ ...JSON.parse(readFileSync(f, "utf8")), removing: "2026-12-24T08:00:00Z" }));
    R.forget("reading-digest");
    expect(existsSync(FILE)).toBe(false);
    expect(marks()).toEqual({});
    const kept = readdirSync(join(HOME, ".local/share/archive"), { recursive: true }).map(String).filter(x => /reading-digest\.md\./.test(x));
    expect(kept).toHaveLength(1);
  });
});
