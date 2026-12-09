// The Alta World docs (docs-world/), with the guarantees of the Alta OS docs (tests/docs-site.test.ts): the pages it
// generates are fresh, every code block is drawn from a file, every page declares its type and has its French twin,
// no internal jargon, the site builds under its base with no dead link and no orphan page, every page has its Markdown
// for agents, and a link to the Alta OS docs points at one of its pages. No network.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
// @ts-ignore: plain ESM scripts of the docs
import { generateWorld } from "../docs-site/scripts/gen-reference.mjs";
// @ts-ignore
import { drawExamples, formatJson, pointer, segments, walk } from "../docs-site/scripts/lib.mjs";
// @ts-ignore
import { DOCS_URL, WORLD_BASE, WORLD_SPECS, WORLD_URL } from "../docs-site/scripts/sites.mjs";
import { RULES } from "../packages/sdk/src/rules";

const ROOT = join(__dirname, "..");
const SITE = join(ROOT, "docs-world");
const DOCS = join(ROOT, "docs-site");
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");

/** Hand-written and generated pages of the site, relative to docs-world/. */
const PAGES: string[] = walk(SITE, (n: string) => n.endsWith(".md"))
  .filter((f: string) => !/^(public|\.vitepress|\.generated|node_modules)\//.test(f) && f !== "README.md");
const EN_ONLY = /^reference\/specs\//;
const TYPES = ["landing", "tutorial", "guide", "concept", "reference", "index", "kit"];
const frontType = (md: string) => /^---\n[\s\S]*?\ntype: "?(\w+)"?\n[\s\S]*?---/.exec(md)?.[1];
/** Does the Alta OS docs have a page at this address (without its host)? */
const docsPage = (path: string) => { const p = path.replace(/^\//, ""); return existsSync(join(DOCS, p === "" || p.endsWith("/") ? `${p}index.md` : `${p}.md`)); };

describe("generated pages", () => {
  it("the specifications of the game's formats regenerate with no difference (run `npm run docs:gen`)", () => {
    const want: Record<string, string> = generateWorld();
    const have = Object.fromEntries(walk(join(SITE, "reference/specs")).map((f: string) => [`reference/specs/${f}`, readFileSync(join(SITE, "reference/specs", f), "utf8")]));
    expect(Object.keys(have).sort()).toEqual(Object.keys(want).sort());
    expect(Object.keys(want).sort()).toEqual(WORLD_SPECS.map((s: string) => `reference/specs/${s}.md`).sort());
    for (const k of Object.keys(want)) expect(have[k], k).toBe(want[k]);
  });

  it("no published anchor disappears: the fields of the game's formats (docs-world/anchors.lock.json)", async () => {
    // @ts-ignore: a plain ESM script of the docs
    const { missingAnchors } = await import("../docs-site/scripts/anchors.mjs");
    expect(missingAnchors("world")).toEqual([]);
    expect(Object.keys(JSON.parse(readFileSync(join(SITE, "anchors.lock.json"), "utf8"))).length).toBeGreaterThan(0);
  });

  it("every <ErrorRef> names a known rule", () => {
    const ids = new Set(RULES.map(r => r.id));
    for (const p of PAGES) for (const [, id] of readFileSync(join(SITE, p), "utf8").matchAll(/<ErrorRef id="([^"]+)"/g)) expect(ids.has(id), `${p}: ${id}`).toBe(true);
  });
});

describe("pages", () => {
  it("every page declares its type", () => {
    expect(PAGES.filter(p => !TYPES.includes(frontType(readFileSync(join(SITE, p), "utf8")) ?? ""))).toEqual([]);
  });

  it("every hand-written page exists in English and in French", () => {
    const hand = PAGES.filter(p => !EN_ONLY.test(p) && !p.startsWith("fr/"));
    expect(hand.filter(p => !existsSync(join(SITE, "fr", p)))).toEqual([]);
    expect(PAGES.filter(p => p.startsWith("fr/") && !existsSync(join(SITE, p.slice(3))))).toEqual([]);
  });

  it("no internal jargon in a published page (outside the specifications): lots, plans, gaps, work passes, our folders", () => {
    const JARGON: [RegExp, string][] = [
      [/\blots? [A-Z]\d?\b/, "lot"], [/\bPLAN(-V\d)?\b/, "plan"], [/\bGAPS?\b/, "GAPS"], [/\bG\d\d\b/, "gap id"], [/\bDX0\b/, "DX0"],
      [/\bP0[a-c]\b/, "phase"], [/\bpasse \d\b|\bpass \d\b/i, "work pass"], [/banc d'essai|test bench/i, "bench"], [/\bwave \d|\bvague \d/i, "wave"],
      [/(^|[\s`(])(core|server|tests|client)\/[\w./-]*/, "repository path"],
    ];
    const hits: string[] = [];
    for (const p of PAGES.filter(p => !EN_ONLY.test(p))) {
      const md = readFileSync(join(SITE, p), "utf8").replace(/^---[\s\S]*?---/, "");
      const prose = segments(md).map((s: any) => s.prose ?? "").join("\n").replace(/\]\([^)]*\)/g, "]").replace(/\s[\w-]+="[^"]*"/g, " ");
      for (const [re, name] of JARGON) { const m = re.exec(prose); if (m) hits.push(`${p}: ${name} (“${m[0].trim()}”)`); }
    }
    expect(hits).toEqual([]);
  });

  it("every example marker of a page points at a real value, printed the way formatJson prints it", () => {
    let n = 0;
    for (const p of PAGES) {
      const md = readFileSync(join(SITE, p), "utf8");
      if (!md.includes("<!-- example:")) continue;
      for (const d of drawExamples(md, { source: p, strict: false }).drawn) {
        n++;
        if (/\.json$/.test(d.path) && !(d.pointer === "#" && d.path.startsWith("docs-site/.generated/"))) expect(d.body, `${p}: ${d.path}${d.pointer}`).toBe(formatJson(pointer(JSON.parse(read(d.path)), d.pointer.slice(1))));
      }
    }
    expect(n).toBeGreaterThan(10);
  });

  it("a link to the other site is written with its address (sites.mjs), never as a path of this one", () => {
    const bad: string[] = [];
    for (const p of PAGES) {
      const md = readFileSync(join(SITE, p), "utf8");
      for (const [, href] of md.matchAll(/https:\/\/world\.altasystem\.ai[^\s)"'`]*/g)) bad.push(`${p}: ${href} (a link to this site is a path)`);
    }
    expect(bad).toEqual([]);
  });
});

describe("the built site", () => {
  let out: string;
  const html: Record<string, string> = {};
  beforeAll(() => {
    out = mkdtempSync(join(tmpdir(), "docs-world-dist-"));
    // VitePress fails the build on a dead internal link (ignoreDeadLinks is off).
    execFileSync(process.execPath, [join(ROOT, "node_modules/vitepress/bin/vitepress.js"), "build", "docs-world", "--outDir", out],
      { cwd: ROOT, stdio: "pipe", env: { ...process.env, VITE_CONFIG_NATIVE_IGNORE_WARNING: "true" } });
    for (const f of walk(out, (n: string) => n.endsWith(".html"))) html[f] = readFileSync(join(out, f), "utf8");
  }, 120_000);
  afterAll(() => out && rmSync(out, { recursive: true, force: true }));

  // Addresses are under the base (/docs/): the built files are not.
  const target = (path: string) => {
    if (!path.startsWith(WORLD_BASE) && `${path}/` !== WORLD_BASE) return undefined;
    const p = decodeURI(path).slice(WORLD_BASE.length);
    return [p, `${p}.html`, `${p.replace(/\/$/, "")}/index.html`, p === "" ? "index.html" : ""].find(c => c && existsSync(join(out, c)) && !c.endsWith("/"));
  };
  const splats = [...readFileSync(join(SITE, "public/_redirects"), "utf8").matchAll(/^(\/\S*)\*\s+(\/\S*):splat\s+30[12]$/gm)].map(m => [m[1], m[2]]);
  const redirected = (path: string) => { const r = splats.find(([from]) => path.startsWith(from)); return r ? r[1] + path.slice(r[0].length) : path; };
  const links = (file: string) => [...html[file].matchAll(/\shref="([^"]+)"/g)].map(m => m[1]).filter(h => !/^(https?:|mailto:|data:)/.test(h))
    .map(h => { const [path, hash] = h.split("#"); return { href: h, hash, abs: path === "" ? `${WORLD_BASE}${file}` : path.startsWith("/") ? path : `${WORLD_BASE}${join(dirname(file), path)}` }; });

  it("has the homes, the quickstart and the reference in both languages", () => {
    for (const p of ["index.html", "fr/index.html", "quickstart.html", "fr/quickstart.html", "guides/quests/create-pack.html", "fr/guides/quest-pack.html", "reference/standards/quests.html", "reference/specs/alta-game-0.3.html", "ui/components/quest-rail.html", "404.html"])
      expect(html[p], p).toBeDefined();
    expect(html["index.html"]).toMatch(/<html lang="en"/);
    expect(html["fr/index.html"]).toMatch(/<html lang="fr"/);
  });

  it("every internal link and anchor resolves to a built page", () => {
    const dead: string[] = [];
    let checked = 0;
    for (const file of Object.keys(html)) for (const l of links(file)) {
      const t = target(redirected(l.abs.replace(/\.html$/, "")));
      checked++;
      if (!t) { dead.push(`${file} -> ${l.href}`); continue; }
      if (l.hash && t.endsWith(".html") && !readFileSync(join(out, t), "utf8").includes(`id="${l.hash}"`)) dead.push(`${file} -> ${l.href} (no anchor)`);
    }
    expect(dead).toEqual([]);
    expect(checked).toBeGreaterThan(500);
  });

  it("a link to the Alta OS docs points at one of its pages; a link to this site's host stays under its address", () => {
    const bad: string[] = [];
    let n = 0;
    for (const [file, page] of Object.entries(html)) {
      for (const [, href] of page.matchAll(/href="(https:\/\/docs\.altasystem\.ai[^"]*)"/g)) {
        n++;
        const path = href.slice(DOCS_URL.length).split("#")[0] || "/";
        // The English-only reference of the Alta OS docs (specifications, core API).
        if (!docsPage(path) && !docsPage(path.replace(/^\/fr\//, "/"))) bad.push(`${file} -> ${href}`);
      }
      for (const [, href] of page.matchAll(/href="(https:\/\/world\.altasystem\.ai[^"]*)"/g)) if (!href.startsWith(`${WORLD_URL}/`)) bad.push(`${file} -> ${href}`);
    }
    expect(bad).toEqual([]);
    expect(n).toBeGreaterThan(0);
  });

  it("no orphan: every page is at most two clicks from the home page", () => {
    const seen = new Set(["index.html", "fr/index.html"]);
    let frontier = [...seen];
    for (let depth = 0; depth < 2; depth++) {
      const next: string[] = [];
      for (const f of frontier) for (const l of (html[f] ? links(f) : [])) { const t = target(l.abs.replace(/\.html$/, "")); if (t?.endsWith(".html") && !seen.has(t)) { seen.add(t); next.push(t); } }
      frontier = next;
    }
    expect(Object.keys(html).filter(f => !seen.has(f) && f !== "404.html")).toEqual([]);
  });

  it("the home page links back to the Alta OS docs for charts, in each language", () => {
    expect(html["index.html"]).toContain(`href="${DOCS_URL}/charts/"`);
    expect(html["fr/index.html"]).toContain(`href="${DOCS_URL}/fr/charts/"`);
  });

  it("links to the repository point at its main branch, and no page loads anything from a third party", () => {
    for (const [file, page] of Object.entries(html)) {
      for (const [, href] of page.matchAll(/href="(https:\/\/github\.com[^"]*)"/g))
        expect(href, file).toMatch(/^https:\/\/github\.com\/altasystem-ai\/alta(\/(blob|tree|edit)\/main\/[\w./-]+|\/issues\/new\?.*)?$/);
      expect([...page.matchAll(/<(?:script|link|img)[^>]+(?:src|href)="(https?:[^"]+)"/g)].map(m => m[1]), file).toEqual([]);
    }
  });

  it("for agents: every page has its Markdown, clean of components, and llms.txt lists every public page", () => {
    const pages = Object.keys(html).filter(f => f !== "404.html");
    const llms = readFileSync(join(out, "llms.txt"), "utf8");
    const frLlms = readFileSync(join(out, "fr/llms.txt"), "utf8");
    for (const f of pages) {
      const md = f.replace(/\.html$/, ".md");
      expect(existsSync(join(out, md)), md).toBe(true);
      const text = readFileSync(join(out, md), "utf8");
      expect(text, md).toMatch(/^# /m);
      expect(text, md).not.toMatch(/<(Steps|Step|Prereqs|TryIt|NextSteps|ErrorRef|Callout|FieldTable|BeforeAfter|template)\b|<!-- example:/);
      if (!EN_ONLY.test(f)) expect(f.startsWith("fr/") ? frLlms : llms, md).toContain(`${WORLD_URL}/${md})`);
    }
    expect(llms).toMatch(/^# Alta World docs/);
    expect(readFileSync(join(out, "llms-full.txt"), "utf8")).toContain("# Make a step that does it");
  });

  it("the sitemap lists the pages under the site's address", () => {
    const map = readFileSync(join(out, "sitemap.xml"), "utf8");
    expect(map).toContain(`<loc>${WORLD_URL}/quickstart</loc>`);
    expect(map).not.toContain("<loc>https://world.altasystem.ai/quickstart");
  });
});

describe("deployment", () => {
  it("is prepared, and run by nothing in the repository", () => {
    const toml = readFileSync(join(SITE, "wrangler.toml"), "utf8");
    expect(toml).toMatch(/PREPARED, NOT RUN/);
    expect(toml).not.toMatch(/account_id|routes?\s*=/);
    for (const f of walk(join(ROOT, ".github/workflows"))) expect(read(`.github/workflows/${f}`), f).not.toMatch(/docs-world\/\.vitepress\/dist --project-name|alta-world-docs/);
  });
});
