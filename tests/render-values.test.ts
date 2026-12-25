// What the render marks of an agent's files become (docs/standards/alta-chart-extensions-0.2.md §9, "Render marks"): read when a
// revision is recorded and kept in the release record, with the engine's fallbacks when the machine's setup wrote
// nothing; engine marks only when the machine knows them. In a temporary home with the fakes: never the real setup.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { chartProblems } from "../core/charts/chart";
import { sandboxEnv } from "./helpers/server";
import { chartAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const home = mkdtempSync(join(tmpdir(), "world-render-values-"));
Object.assign(process.env, sandboxEnv(home, { ALTA_CHARTS: join(ROOT, "examples/chart-agent") }));
delete process.env.ALTA_OWNER; delete process.env.LC_ALL; delete process.env.LC_MESSAGES;
process.env.LANG = "fr_FR.UTF-8"; process.env.TZ = "Asia/Bangkok";
const V = await import("../server/lib/render-values.mjs" as any);
const releases = await import("../server/lib/releases.mjs" as any);
const { renderInput } = await import("../server/runtimes/render-input.mjs" as any);

const mac = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "terminal", "audio", "keychain"] };
const toml = join(home, ".config/alta/system.toml");
const relFile = () => JSON.parse(readFileSync(join(home, ".local/state/alta/charts/morning-brief/release.json"), "utf8"));
const texts = () => renderInput({ chart: "morning-brief", agent: "brief" }).files.map((f: any) => f.text).join("\n");

describe("renderValuesOf (pure)", () => {
  it("nothing known: the engine's fallbacks, no engine mark", () => {
    expect(V.renderValuesOf({ home: "/h" })).toEqual({ owner_slug: "owner", owner_display: "owner", language: "English", timezone: "UTC", home: "/h" });
    expect(V.renderValuesOf({ home: "/h", env: { LANG: "de_DE.UTF-8", TZ: "Europe/Berlin" } })).toMatchObject({ language: "German", timezone: "Europe/Berlin" });
    expect(V.renderValuesOf({ home: "/h", locale: "ja-JP", zone: "Asia/Tokyo" })).toMatchObject({ language: "Japanese", timezone: "Asia/Tokyo" });
    expect(V.renderValuesOf({ home: "/h", tzFile: "Europe/Lisbon\n", zone: "Asia/Tokyo" })).toMatchObject({ timezone: "Europe/Lisbon" });
  });
  it("system.toml first, then the owner profile; the display name falls back to the slug", () => {
    expect(V.renderValuesOf({ home: "/h", toml: { owner: "sam" } })).toMatchObject({ owner_slug: "sam", owner_display: "sam" });
    expect(V.renderValuesOf({ home: "/h", toml: { owner: "sam", display_name: "Sam Lee", language: "French", timezone: "Europe/Paris" }, profile: { slug: "kim", display_name: "Kim", language: "Thai", timezone: "Asia/Bangkok" } }))
      .toMatchObject({ owner_slug: "sam", owner_display: "Sam Lee", language: "French", timezone: "Europe/Paris" });
    expect(V.renderValuesOf({ home: "/h", profile: { slug: "kim", display_name: "Kim", language: "Thai", timezone: "Asia/Bangkok" } }))
      .toMatchObject({ owner_slug: "kim", owner_display: "Kim", language: "Thai", timezone: "Asia/Bangkok" });
    // ALTA_OWNER wins, as in the engine; a slug or zone that is malformed is not used.
    expect(V.renderValuesOf({ home: "/h", env: { ALTA_OWNER: "lee" }, toml: { owner: "sam" } }).owner_slug).toBe("lee");
    expect(V.renderValuesOf({ home: "/h", toml: { owner: "Not A Slug", timezone: "nowhere" } })).toMatchObject({ owner_slug: "owner", timezone: "UTC" });
  });
  it("the engine marks only when the machine knows them", () => {
    const v = V.renderValuesOf({ home: "/h", toml: { engine: "~/alta/engine", os_repo: "~/core", engine_version: "v1.2.0", default_model: "anthropic/claude", telegram_group: "-1001234567" } });
    expect(v).toMatchObject({ engine: "/h/alta/engine", agents: "/h/alta/engine/agents", os_repo: "/h/core", template_ref: "v1.2.0", model_primary: "anthropic/claude", telegram_group: "-1001234567" });
    expect(v.telegram_topic).toBeUndefined();
    expect(V.renderValuesOf({ home: "/h", toml: { telegram: "skip" } })).toMatchObject({ telegram_group: "none", telegram_topic: "none" });
    expect(V.languageOf("pt-BR")).toBe("Portuguese");
    expect(V.languageOf("xx")).toBe("English");
  });
});

describe("a release keeps its render values", () => {
  beforeAll(() => mkdirSync(join(home, ".config/alta"), { recursive: true }));
  afterEach(() => { rmSync(join(home, ".local/state/alta/charts"), { recursive: true, force: true }); rmSync(toml, { force: true }); });

  it("without a system.toml: the fallbacks, and no owner mark left in the agent's files", async () => {
    await releases.admit({ id: "morning-brief" }, mac);
    // morning-brief allows the machine's memory (gbrain): a chart of the machine scope (RFC 0020 §3).
    expect(relFile().render).toEqual({ owner_slug: "owner", owner_display: "owner", language: "French", timezone: "Asia/Bangkok", home, space: "machine", space_title: "This machine" });
    const t = texts();
    expect(t).not.toMatch(/\{\{(owner_display|language)\}\}/);
    expect(t).toContain("owner");
  });

  it("with a system.toml: its values; an upgrade reads them again and writes the agent's files again", async () => {
    writeFileSync(toml, 'schema = 1\nowner = "sam"\ndisplay_name = "Sam Lee"\nlanguage = "English"\ntimezone = "Europe/Paris"\n');
    await releases.admit({ id: "morning-brief" }, mac);
    expect(relFile().render).toMatchObject({ owner_slug: "sam", owner_display: "Sam Lee", language: "English", timezone: "Europe/Paris", home });
    expect(texts()).toContain("Sam Lee");
    // The machine's name changes: the kept values stay until a new revision, which reads them again.
    writeFileSync(toml, 'schema = 1\nowner = "sam"\ndisplay_name = "Samantha"\nlanguage = "English"\ntimezone = "Europe/Paris"\n');
    expect(texts()).toContain("Sam Lee");
    expect(releases.template({ id: "morning-brief" }, mac).rewrite).toEqual(["part-agent-brief"]);
    await releases.admit({ id: "morning-brief" }, mac);
    expect(relFile()).toMatchObject({ revision: 2, render: { owner_display: "Samantha" } });
    expect(texts()).toContain("Samantha");
    expect(releases.template({ id: "morning-brief" }, mac).rewrite).toEqual([]);
  });
});

describe("alta lint: an engine mark in a community chart is a warning", () => {
  const chart = (origin: string) => ({ ...chartAt(join(ROOT, "examples/chart-agent/morning-brief/chart.json")), origin });
  const files = (soul: string) => {
    const dir = join(ROOT, "examples/chart-agent/morning-brief");
    const out: Record<string, { size: number; text?: string }> = {};
    for (const p of ["chart.json", "agents/brief/SOUL.md", "agents/brief/IDENTITY.md", "agents/brief/AGENTS.md", "automations/morning-brief.message.md"]) {
      try { const text = readFileSync(join(dir, p), "utf8"); out[p] = { size: text.length, text }; } catch {}
    }
    out["agents/brief/SOUL.md"] = { size: soul.length, text: soul };
    return out;
  };
  const rule = (origin: string, soul: string) => chartProblems(chart(origin), { files: files(soul) } as any).filter(x => x.rule === "chart.render-engine");
  it("warns once per file, naming the marks; owner marks and Alta's own charts are quiet", () => {
    const w = rule("community", "Repo {{os_repo}}, topic {{telegram_topic}}, again {{os_repo}}, for {{owner_display}}.");
    expect(w).toHaveLength(1);
    expect(w[0]).toMatchObject({ level: "warning" });
    expect(w[0].msg).toContain("{{os_repo}}, {{telegram_topic}}");
    expect(rule("community", "For {{owner_display}} in {{language}}.")).toEqual([]);
    expect(rule("alta", "Repo {{os_repo}}.")).toEqual([]);
  });
});

describe("alta lint: a render mark in a skill file is a warning", () => {
  const c = chartAt(join(ROOT, "examples/chart-agent/morning-brief/chart.json"));
  const rule = (path: string, text: string) => chartProblems(c, { files: { "chart.json": { size: 10, text: "{}" }, [path]: { size: text.length, text } } } as any).filter(x => x.rule === "chart.render-skill");
  it("names the render marks of a skill, never another placeholder nor an agent's file", () => {
    const w = rule("skills/notes/SKILL.md", "Ask {{owner_display}} in {{language}}; keep `{{count}}` as it is.");
    expect(w).toHaveLength(1);
    expect(w[0]).toMatchObject({ level: "warning" });
    expect(w[0].msg).toContain("{{owner_display}}, {{language}}");
    expect(w[0].msg).not.toContain("count");
    expect(rule("skills/notes/SKILL.md", "Placeholders such as {{count}} are kept.")).toEqual([]);
    expect(rule("agents/brief/SOUL.md", "For {{owner_display}}.")).toEqual([]);
  });
});
