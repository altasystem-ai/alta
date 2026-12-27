// A chart's privacy (docs/standards/alta-chart-extensions-0.2.md, "Privacy"): personal by default, shareable when it says so; what
// a shareable chart must not hold; `alta lint` applies the owner's private keyword list; `alta package --public`
// refuses a personal chart; `alta chart new` writes "privacy": "personal" for an agent and a team.

import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { chartProblems, chartPrivacy, privacyFindings, PRIVACY_KINDS, CHART_KINDS, type ChartFile } from "../core/charts/chart";
import { main, EXIT } from "../tools/cli/src/world/cli";
import { privacyKeywords } from "../tools/cli/src/check";
import { RULES } from "../packages/sdk/src/rules";
import { chartAt, writtenAt } from "./helpers/charts";
import { SCHEMAS } from "../packages/sdk/src/schemas";

const temps: string[] = [];
const tmp = () => { const d = mkdtempSync(join(tmpdir(), "alta-privacy-test-")); temps.push(d); return d; };
afterAll(() => { for (const d of temps) rmSync(d, { recursive: true, force: true }); });

async function alta(argv: string[], cwd: string) {
  let out = "", err = "";
  const code = await main(argv, { out: s => { out += s + "\n"; }, err: s => { err += s + "\n"; }, cwd });
  return { code, out, err };
}

const BASE = {
  schema: "alta.chart/engine", id: "helper", version: "0.1.0", kind: "agent",
  title: { en: "Helper", fr: "Helper" }, summary: { en: "Helps.", fr: "Aide." }, author: "you", license: "MIT", price: "free", origin: "alta",
  support: { platforms: [{ os: "macos" }] }, capabilities: [], parts: [], proofs: { ready: [] },
};
const rulesOf = (c: unknown, env: Parameters<typeof chartProblems>[1] = {}) => chartProblems(c, env).filter(p => p.level !== "warning" && p.rule.startsWith("chart.privacy")).map(p => p.rule);

describe("the field", () => {
  it("absent means personal; only personal or shareable; only on the kinds that may say it", () => {
    expect(chartPrivacy({})).toBe("personal");
    expect(chartPrivacy({ privacy: "personal" })).toBe("personal");
    expect(chartPrivacy({ privacy: "shareable" })).toBe("shareable");
    expect(rulesOf(BASE)).toEqual([]);
    expect(rulesOf({ ...BASE, privacy: "personal" })).toEqual([]);
    expect(rulesOf({ ...BASE, privacy: "shareable" })).toEqual([]);
    expect(rulesOf({ ...BASE, privacy: "public" })).toEqual(["chart.privacy"]);
    expect([...PRIVACY_KINDS]).toEqual(["agent", "team", "module", "package", "skill"]);
    for (const k of CHART_KINDS.filter(k => !PRIVACY_KINDS.includes(k))) expect(rulesOf({ ...BASE, kind: k, privacy: "personal" }), k).toContain("chart.privacy");
  });
  it("is in the JSON schema, and every rule has its fix", () => {
    const root = (SCHEMAS["alta.chart"] as any).properties;
    expect(root.extensions.properties["ai.altasystem.store"].properties.privacy.enum).toEqual(["personal", "shareable"]);
    const ids = RULES.map(r => r.id);
    for (const r of ["chart.privacy", "chart.privacy-secret", "chart.privacy-token", "chart.privacy-home-path", "chart.privacy-email", "chart.privacy-keyword"]) expect(ids, r).toContain(r);
  });
});

describe("what a shareable chart must not hold", () => {
  const share = (extra: Record<string, unknown>) => ({ ...BASE, privacy: "shareable", ...extra });
  it("a secret", () => expect(rulesOf(share({ why: { en: "uses sk-abc123", fr: "x" } }))).toEqual(["chart.privacy-secret"]));
  it("a token-shaped string", () => expect(rulesOf(share({ $comment: "aB3dE5fG7hJ9kL1mN3pQ5rS7tU9vW1xY3z" }))).toEqual(["chart.privacy-token"]));
  it("an absolute home path; ~/ is fine", () => {
    expect(rulesOf(share({ $comment: "reads /Users/jane/notes" }))).toEqual(["chart.privacy-home-path"]);
    expect(rulesOf(share({ $comment: "reads /home/jane/notes" }))).toEqual(["chart.privacy-home-path"]);
    expect(rulesOf(share({ $comment: "reads ~/notes and /Users/Shared/x" }))).toEqual([]);
  });
  it("an e-mail address; example domains are fine", () => {
    expect(rulesOf(share({ $comment: "write to jane@acme.io" }))).toEqual(["chart.privacy-email"]);
    expect(rulesOf(share({ $comment: "write to you@example.com or me@mail.invalid" }))).toEqual([]);
  });
  it("a commit and a digest in source are not tokens", () => {
    expect(rulesOf(share({ origin: "community", source: { git: "https://example.invalid/you/helper", commit: "a".repeat(40), sha256: "b".repeat(64) } }))).toEqual([]);
  });
  it("the files of the folder are read too, and the private keyword list (never printing the word)", () => {
    const files: Record<string, ChartFile> = { "chart.json": { size: 1 }, "agents/helper/SOUL.md": { size: 10, text: "Project zebracorn, see /Users/jane/x" } };
    const ps = chartProblems(share({}), { files, privacyKeywords: [/zebracorn/i] }).filter(p => p.rule.startsWith("chart.privacy"));
    expect(ps.map(p => [p.rule, p.field])).toEqual([["chart.privacy-home-path", "agents/helper/SOUL.md"], ["chart.privacy-keyword", "agents/helper/SOUL.md"]]);
    expect(JSON.stringify(ps)).not.toContain("zebracorn");
    expect(JSON.stringify(ps)).not.toContain("jane");
  });
  it("a personal chart may hold all of it", () => {
    const files: Record<string, ChartFile> = { "chart.json": { size: 1 }, "agents/helper/SOUL.md": { size: 10, text: "jane@acme.io /Users/jane zebracorn" } };
    expect(rulesOf({ ...BASE, $comment: "jane@acme.io" }, { files, privacyKeywords: [/zebracorn/] })).toEqual([]);
  });
  it("privacyFindings is pure and names rules only", () => {
    expect(privacyFindings("nothing here")).toEqual([]);
    expect(privacyFindings("password=hunter2 jane@acme.io", [/x^/])).toEqual(["chart.privacy-secret", "chart.privacy-email"]);
  });
});

const share = (file: string) => { const c = writtenAt(dirname(file)); writeFileSync(file, JSON.stringify({ ...c, extensions: { ...c.extensions, "ai.altasystem.store": { privacy: "shareable" } } }, null, 2)); };

describe("the command line", () => {
  let saved: string | undefined;
  beforeEach(() => { saved = process.env.ALTA_PRIVACY_KEYWORDS; });
  afterEach(() => { if (saved === undefined) delete process.env.ALTA_PRIVACY_KEYWORDS; else process.env.ALTA_PRIVACY_KEYWORDS = saved; });

  it("a chart of alta chart new says nothing: an agent and a team are personal", async () => {
    const d = tmp();
    for (const [dir, kind] of [["my-agent", "agent"], ["my-team", "team"], ["my-module", "module"]]) {
      expect((await alta(["chart", "new", dir, "--kind", kind], d)).code).toBe(EXIT.ok);
      expect(JSON.parse(readFileSync(join(d, dir, "chart.json"), "utf8")).extensions?.["ai.altasystem.store"]?.privacy, kind).toBeUndefined();
      if (kind !== "module") expect(chartPrivacy(chartAt(join(d, dir, "chart.json"))), kind).toBe("personal");
    }
  });
  it("the keyword list: one expression per line, comments skipped, no file = empty", () => {
    const d = tmp();
    writeFileSync(join(d, "kw.txt"), "# mine\nzebracorn\n\n(bad\nacme\\s+corp\n");
    const kw = privacyKeywords({ ALTA_PRIVACY_KEYWORDS: join(d, "kw.txt") });
    expect(kw.map(r => r.source)).toEqual(["zebracorn", "acme\\s+corp"]);
    expect(privacyKeywords({ ALTA_PRIVACY_KEYWORDS: join(d, "none.txt") })).toEqual([]);
  });
  it("alta lint applies the keyword list to a shareable chart only, and never prints the word", async () => {
    const d = tmp();
    await alta(["chart", "new", "my-agent"], d);
    writeFileSync(join(d, "kw.txt"), "zebracorn\n");
    process.env.ALTA_PRIVACY_KEYWORDS = join(d, "kw.txt");
    const soul = join(d, "my-agent", "AGENTS.md");
    expect(existsSync(soul)).toBe(true);
    writeFileSync(soul, readFileSync(soul, "utf8") + "\nProject zebracorn.\n");
    expect((await alta(["lint", "my-agent"], d)).code).toBe(EXIT.ok);   // personal: the list is not applied
    const p = join(d, "my-agent", "chart.json");
    share(p);
    const r = await alta(["lint", "my-agent"], d);
    expect(r.code).toBe(EXIT.problems);
    expect(r.out).toContain("[chart.privacy-keyword]");
    expect(r.out).toContain("AGENTS.md");
    expect(r.out + r.err).not.toContain("zebracorn");
  });
  it("alta package --public refuses a personal chart and says how to share; a shareable one is packaged", async () => {
    const d = tmp();
    process.env.ALTA_PRIVACY_KEYWORDS = join(d, "none.txt");
    await alta(["chart", "new", "my-agent"], d);
    const r = await alta(["package", "my-agent", "--public", "--out", "a.tar"], d);
    expect(r.code).toBe(EXIT.problems);
    expect(r.err).toContain('this chart is personal (privacy: "personal"');
    expect(r.err).toContain('"privacy": "shareable"');
    expect(r.err).toContain("/charts/guides/share");
    expect(existsSync(join(d, "a.tar"))).toBe(false);
    expect((await alta(["package", "my-agent", "--out", "b.tar"], d)).code).toBe(EXIT.ok);   // not for a public repo: fine
    const p = join(d, "my-agent", "chart.json");
    share(p);
    expect((await alta(["package", "my-agent", "--public", "--out", "c.tar"], d)).code).toBe(EXIT.ok);
    writeFileSync(p, readFileSync(p, "utf8").replace(/"privacy": "shareable"/, ""));
    const r2 = await alta(["package", "my-agent", "--public", "--out", "d.tar"], d);
    expect(r2.code).toBe(EXIT.problems);
    expect(r2.err).toContain("the default");
  });
});
