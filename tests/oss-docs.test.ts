// The community and governance documents of the repository (README, CONTRIBUTING, SECURITY, ..., rfcs/, docs/oss/):
// every one exists, every relative link and anchor resolves, they read as written for an outside reader (no
// internal names), the only e-mail address they hold is the project's contact, and the licence switch
// script is a dry run unless told otherwise. No network.
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";
// @ts-ignore: plain ESM script
import { apply, plan } from "../scripts/oss/set-license.mjs";

const ROOT = join(__dirname, "..");

const ROOT_DOCS = ["README.md", "CONTRIBUTING.md", "SECURITY.md", "CODE_OF_CONDUCT.md", "GOVERNANCE.md", "MAINTAINERS.md",
  "ROADMAP.md", "TRADEMARKS.md", "SUPPORT.md", "NOTICE", "THIRD-PARTY-NOTICES"];
const RFCS = ["rfcs/README.md", "rfcs/0000-template.md", "rfcs/0001-locality-and-external-services.md"];
const OSS = ["OPEN-PRIVATE-SPLIT", "LICENSING", "SPEC-VERSIONING", "SECURITY-MODEL", "THREAT-MODEL", "TELEMETRY",
  "MARKETPLACE-MODERATION", "MARKETPLACE-PAID", "NAMING", "DECISIONS", "README"].map(n => `docs/oss/${n}.md`);
const FILES = [...ROOT_DOCS, ...RFCS, ...OSS];

const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
/** The text without fenced code blocks (links and words inside them are examples). */
const prose = (md: string) => md.replace(/^```[\s\S]*?^```/gm, "");
/** GitHub's heading anchor: lower case, punctuation dropped, spaces to dashes. */
const slug = (h: string) => h.trim().toLowerCase().replace(/`/g, "").replace(/[^\p{L}\p{N} _-]/gu, "").replace(/ /g, "-");
const anchors = (md: string) => new Set(prose(md).split("\n").filter(l => /^#{1,6} /.test(l)).map(l => slug(l.replace(/^#+ /, ""))));

describe("community documents", () => {
  it("every document exists", () => {
    for (const f of FILES) expect(existsSync(join(ROOT, f)), f).toBe(true);
  });

  it("every relative link and anchor resolves", () => {
    const bad: string[] = [];
    for (const f of FILES.filter(f => f.endsWith(".md"))) {
      const md = prose(read(f));
      for (const m of md.matchAll(/\]\(([^)\s]+)\)/g)) {
        const target = m[1];
        if (/^(https?:|mailto:)/.test(target)) continue;
        const [path, hash] = target.split("#");
        const abs = path ? resolve(dirname(join(ROOT, f)), path) : join(ROOT, f);
        if (!abs.startsWith(ROOT) || !existsSync(abs)) { bad.push(`${f}: ${target} (no such file)`); continue; }
        if (hash && abs.endsWith(".md") && statSync(abs).isFile() && !anchors(readFileSync(abs, "utf8")).has(hash))
          bad.push(`${f}: ${target} (no such heading in ${relative(ROOT, abs)})`);
      }
    }
    expect(bad).toEqual([]);
  });

  it("reads as written for an outside reader: no internal names", () => {
    // Inline code is left out: a file path such as `HANDOFF.md` may be named in the open/private table.
    const BANNED = [/\bWP-\d+/, /\blots?\b/i, /\bwave \d/i, /\btonight\b/i, /\bcoordinator\b/i, /\bhandoffs?\b/i, /§/,
      /\bPLAN-V\d/, /\bthis plan\b/i];
    const found: string[] = [];
    for (const f of FILES) {
      const text = prose(read(f)).replace(/`[^`\n]*`/g, "");
      for (const re of BANNED) if (re.test(text)) found.push(`${f}: ${re}`);
    }
    expect(found).toEqual([]);
  });

  it("names one contact address, the project's own, and no other", () => {
    const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;
    for (const f of FILES) for (const m of read(f).matchAll(EMAIL)) expect(m[0], f).toBe("security@altasystem.ai");
    for (const f of ["SECURITY.md", "CODE_OF_CONDUCT.md", "TRADEMARKS.md"]) expect(read(f), f).toContain("mailto:security@altasystem.ai");
  });

  it("every decision has the owner's answer, dated", () => {
    const md = read("docs/oss/DECISIONS.md");
    const sections = md.split(/^## /m).slice(1);
    expect(sections.map(s => s.split(".")[0])).toEqual(["D1", "D2", "D3", "D4", "D5", "D6", "D7", "D8", "D9", "D10", "D11"]);
    for (const s of sections) expect(s, s.slice(0, 30)).toMatch(/^Owner's answer \(\d{4}-\d{2}-\d{2}\): \S/m);
  });

  it("the RFC index lists every RFC of the folder", () => {
    const index = read("rfcs/README.md");
    for (const f of RFCS.filter(f => /\/\d{4}-/.test(f) && !f.includes("0000-"))) expect(index).toContain(f.slice("rfcs/".length));
  });
});

describe("scripts/oss/set-license.mjs", () => {
  it("lists the fields still MIT (the example charts) and leaves the repository untouched", () => {
    const before = read("package.json");
    const rows: { file: string; from: string; to: string }[] = plan({ root: ROOT, to: "Apache-2.0" });
    const files = rows.map(r => r.file);
    expect(files).toContain("examples/minimal/my-chart/chart.json");
    expect(files).not.toContain("packages/sdk/package.json");
    expect(files).not.toContain("engine/chart.json");
    expect(files.some(f => f.startsWith("tests/") || f.includes("node_modules") || f.includes("_wanted"))).toBe(false);
    expect(files).not.toContain("examples/chart-team/studio/chart.json");   // "LicenseRef-Proprietary" on purpose
    expect(read("package.json")).toBe(before);
  });

  it("rewrites only the field, and only with --write (applied to a copy)", () => {
    const tmp = mkdtempSync(join(tmpdir(), "oss-license-"));
    try {
      writeFileSync(join(tmp, "package.json"), '{\n  "name": "x",\n  "license": "MIT"\n}\n');
      cpSync(join(ROOT, "examples/chart-team"), join(tmp, "examples/chart-team"), { recursive: true });
      cpSync(join(ROOT, "examples/minimal"), join(tmp, "examples/minimal"), { recursive: true });
      const rows = plan({ root: tmp, to: "Apache-2.0" });
      expect(rows.map((r: { file: string }) => r.file).sort()).toEqual(["examples/chart-team/support-desk/chart.json", "examples/minimal/my-chart/chart.json", "package.json"]);
      const old = readFileSync(join(tmp, "package.json"), "utf8");
      apply(rows, tmp);
      const now = readFileSync(join(tmp, "package.json"), "utf8");
      expect(now).toBe(old.replace('"license": "MIT"', '"license": "Apache-2.0"'));
      expect(readFileSync(join(tmp, "examples/chart-team/studio/chart.json"), "utf8")).toContain('"LicenseRef-Proprietary"');
    } finally { rmSync(tmp, { recursive: true, force: true }); }
  });
});

describe("docs/oss/README.md", () => {
  it("lists every document of docs/oss, DECISIONS.md first", async () => {
    const { readdirSync } = await import("node:fs");
    const md = read("docs/oss/README.md");
    const own = readdirSync(join(ROOT, "docs/oss")).filter(f => /\.(md|json)$/.test(f) && f !== "README.md");
    for (const f of own) expect(md, f).toContain(`](${f})`);
    const at = (f: string) => md.indexOf(`](${f})`);
    for (const f of own.filter(f => f !== "DECISIONS.md")) expect(at("DECISIONS.md"), f).toBeLessThan(at(f));
  });
});
