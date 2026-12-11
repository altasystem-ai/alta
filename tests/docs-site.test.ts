// The developer docs (docs-site/, plan docs/DOCS-V2.md): generated pages are fresh, every code block is drawn from a
// file, the site builds with no dead link and no orphan page, published pages speak to authors (no internal jargon),
// every page declares its type, and the theme reads well in both modes. No network.
// This is the global space of the documentation; the product spaces (docs-world/, docs-company/) have the same
// guarantees in tests/docs-spaces.test.ts. A link from this space to another is checked here against its pages.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
// @ts-ignore: plain ESM scripts of the site
import { generate, generateWorld } from "../docs-site/scripts/gen-reference.mjs";
// @ts-ignore
import { layerOf } from "../scripts/layers.mjs";
// @ts-ignore
import { generate as generateErrors } from "../docs-site/scripts/gen-errors.mjs";
// @ts-ignore
import { generate as generateQuickstart } from "../docs-site/scripts/gen-quickstart.mjs";
import { RULES, ruleUrl } from "../packages/sdk/src/rules";
// Both spaces' rules: World's entry registers its own.
import "../packages/sdk/src/world/index";
import { pack } from "../packages/sdk/src/pack";
// @ts-ignore
import { drawExamples, formatJson, pointer, segments, sourceOf, walk } from "../docs-site/scripts/lib.mjs";
// @ts-ignore
import { unresolved } from "../docs-site/scripts/links.mjs";
// @ts-ignore
import { DOCS_URL, MOVED, EN_ONLY_MOVED, SPACES, WORLD_PATH, repointMoved, spaceOfPath } from "../docs-site/scripts/sites.mjs";

const ROOT = join(__dirname, "..");
const SITE = join(ROOT, "docs-site");
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");

/** Hand-written and generated pages of the site, relative to docs-site/. */
const PAGES: string[] = walk(SITE, (n: string) => n.endsWith(".md"))
  .filter((f: string) => !/^(scripts|public|\.vitepress|node_modules)\//.test(f) && !["README.md", "GLOSSARY.md"].includes(f));
const ADVANCED = /^reference\/advanced\/(core-api|specs)\//;
const TYPES = ["landing", "tutorial", "guide", "concept", "reference", "index", "kit"];
const frontType = (md: string) => /^---\n[\s\S]*?\ntype: "?(\w+)"?\n[\s\S]*?---/.exec(md)?.[1];

describe("generated pages", () => {
  it("the advanced reference regenerates with no difference (run `npm run docs:ref` after changing docs/standards or core)", () => {
    const want: Record<string, string> = generate();
    const have = Object.fromEntries(["reference/advanced/specs", "reference/advanced/core-api"].flatMap(d => walk(join(SITE, d)).map((f: string) => [`${d}/${f}`, readFileSync(join(SITE, d, f), "utf8")])));
    expect(Object.keys(have).sort()).toEqual(Object.keys(want).sort());
    for (const k of Object.keys(want)) expect(have[k], k).toBe(want[k]);
  });

  it("every export of core/ has its heading in the core API, in the space of its file's layer", () => {
    const want: Record<string, string> = generate();
    const world: Record<string, string> = generateWorld();
    for (const f of walk(join(ROOT, "core"), (n: string) => n.endsWith(".ts"))) {
      const slug = f.replace(/\.ts$/, "").replace(/\//g, "-");
      // The apps layer's files (scripts/layers.mjs) are documented in the World space, the others in the global space.
      const apps = layerOf(`core/${f}`) === "apps";
      expect(want[`reference/advanced/core-api/${slug}.md`] !== undefined, `${f} in the global space`).toBe(!apps);
      const page = apps ? world[`reference/core-api/${slug}.md`] : want[`reference/advanced/core-api/${slug}.md`];
      expect(page, f).toBeDefined();
      for (const [, name] of read(`core/${f}`).matchAll(/^export (?:async )?(?:function|const|let|interface|type|class|enum) (\w+)/gm))
        expect(page, `${f}: ${name}`).toContain(`### \`${name}\``);
    }
  });

  it("the errors page and the quickstart's outputs regenerate with no difference (run `npm run docs:gen`)", () => {
    for (const [f, want] of Object.entries({ ...generateErrors(), ...generateQuickstart() } as Record<string, string>)) expect(readFileSync(join(SITE, f), "utf8"), f).toBe(f.endsWith(".md") ? repointMoved(want) : want);
  });

  it("every generator of the docs is up to date: fields, lists, the guides' outputs, troubleshooting (run `npm run docs:gen`)", () => {
    expect(() => execFileSync(process.execPath, [join(SITE, "scripts/gen-all.mjs"), "--check"], { cwd: ROOT, stdio: "pipe" })).not.toThrow();
  }, 300_000);

  it("no published anchor disappears: rules, fields, executors, check types (anchors.lock.json)", async () => {
    // @ts-ignore: a plain ESM script of the site
    const { missingAnchors } = await import("../docs-site/scripts/anchors.mjs");
    expect(missingAnchors("docs")).toEqual([]);
  });

  it("every rule of alta check has its anchor on the errors page of its space, the one the CLI prints", () => {
    const pages = { protocol: readFileSync(join(SITE, "reference/errors.md"), "utf8"), world: readFileSync(join(ROOT, "docs-world/reference/errors.md"), "utf8") };
    for (const r of RULES) {
      const [url, anchor] = ruleUrl(r.id).split("#");
      expect(url, r.id).toBe(`${DOCS_URL}${r.space === "world" ? "/world" : ""}/reference/errors`);
      expect(pages[r.space], r.id).toContain(`### \`${r.id}\` {#${anchor}}`);
      expect(pages[r.space === "world" ? "protocol" : "world"], r.id).not.toContain(`{#${anchor}}`);
    }
    expect(new Set(RULES.map(r => r.id)).size).toBe(RULES.length);
  });

  it("the home page's badge names the CLI's version (tools/cli/package.json), in both languages", () => {
    const [major, minor] = JSON.parse(read("tools/cli/package.json")).version.split(".");
    for (const p of ["index.md", "fr/index.md"]) expect(readFileSync(join(SITE, p), "utf8"), p).toMatch(new RegExp(`<b>CLI</b> alta ${major}\\.${minor} ·`));
  });

  it("every <ErrorRef> names a known rule", () => {
    const ids = new Set(RULES.map(r => r.id));
    for (const p of PAGES) for (const [, id] of readFileSync(join(SITE, p), "utf8").matchAll(/<ErrorRef id="([^"]+)"/g)) expect(ids.has(id), `${p}: ${id}`).toBe(true);
  });

  it("the example catalog the store guides quote holds the real digest of each chart folder (alta package's tree digest)", () => {
    const cat = JSON.parse(read("examples/catalog.json"));
    for (const e of cat.charts) {
      const dir = join(ROOT, "examples", e.path);
      const files = walk(dir).map((p: string) => ({ path: p, bytes: new Uint8Array(readFileSync(join(dir, p))) }));
      expect(pack(files).tree, e.id).toBe(e.sha256);
    }
  });

  it("work notes are not published: no GAPS page, no index of the work folder", () => {
    expect(PAGES.filter(p => /GAPS/i.test(p))).toEqual([]);
  });
});

describe("pages", () => {
  it("every page declares its type (tutorial, guide, concept, reference, index, landing)", () => {
    const bad = PAGES.filter(p => !TYPES.includes(frontType(readFileSync(join(SITE, p), "utf8")) ?? ""));
    expect(bad).toEqual([]);
  });

  it("every hand-written page exists in English and in French", () => {
    const hand = PAGES.filter(p => !ADVANCED.test(p) && !p.startsWith("fr/") && !p.startsWith("_"));
    expect(hand.filter(p => !existsSync(join(SITE, "fr", p)))).toEqual([]);
    expect(PAGES.filter(p => p.startsWith("fr/") && !existsSync(join(SITE, p.slice(3))))).toEqual([]);
  });

  it("no internal jargon in a published page (outside Advanced): lots, plans, gaps, work passes, our folders", () => {
    const JARGON: [RegExp, string][] = [
      [/\blots? [A-Z]\d?\b/, "lot"], [/\bPLAN(-V\d)?\b/, "plan"], [/\bGAPS?\b/, "GAPS"], [/\bG\d\d\b/, "gap id"], [/\bDX0\b/, "DX0"],
      [/\bP0[a-c]\b/, "phase"], [/\bpasse \d\b|\bpass \d\b/i, "work pass"], [/banc d'essai|test bench/i, "bench"], [/\bwave \d|\bvague \d/i, "wave"],
      [/(^|[\s`(])(core|server|tests|client)\/[\w./-]*/, "repository path"],
    ];
    const hits: string[] = [];
    for (const p of PAGES.filter(p => !ADVANCED.test(p) && !p.includes("reference/advanced/"))) {
      const md = readFileSync(join(SITE, p), "utf8").replace(/^---[\s\S]*?---/, "");
      // Prose only: no code blocks, no link targets, no HTML attributes.
      const prose = segments(md).map((s: any) => s.prose ?? "").join("\n").replace(/\]\([^)]*\)/g, "]").replace(/\s[\w-]+="[^"]*"/g, " ");
      for (const [re, name] of JARGON) { const m = re.exec(prose); if (m) hits.push(`${p}: ${name} (“${m[0].trim()}”)`); }
    }
    expect(hits).toEqual([]);
  });

  it("the jargon check does catch jargon", () => {
    expect(/\blots? [A-Z]\d?\b/.test("arrive avec le lot K1")).toBe(true);
    expect(/(^|[\s`(])(core|server|tests|client)\/[\w./-]*/.test("see `core/quests/standard.ts`")).toBe(true);
  });
});

describe("code blocks are drawn from files", () => {
  let root: string;
  beforeAll(() => {
    root = mkdtempSync(join(tmpdir(), "docs-site-"));
    mkdirSync(join(root, "examples/x"), { recursive: true });
    writeFileSync(join(root, "examples/x/a.json"), JSON.stringify({ deep: { value: 42, list: [1, 2] } }));
    writeFileSync(join(root, "examples/x/run.sh"), "echo hi\n");
  });
  afterAll(() => rmSync(root, { recursive: true, force: true }));

  it("a block the page copied wrong still shows the file (nothing is copied from the page)", () => {
    const { md: out } = drawExamples("# G\n\n<!-- example: examples/x/a.json#/deep -->\n```json [a.json]\n{ \"value\": 41 }\n```\n", { root });
    expect(out).toContain('{ "value": 42, "list": [1, 2] }');
    expect(out).not.toContain("41");
    expect(out).toContain("```json [a.json]");
  });
  it("a non-JSON file is printed whole", () => {
    expect(drawExamples("<!-- example: examples/x/run.sh -->\n```sh\nanything\n```\n", { root }).md).toContain("```sh\necho hi\n```");
  });
  it("refuses a missing file and a pointer to nothing; a page may hold unmarked blocks only when not strict", () => {
    expect(() => drawExamples("```json\n{}\n```\n", { root })).toThrow(/not drawn from examples/);
    expect(drawExamples("```json\n{}\n```\n", { root, strict: false }).drawn).toEqual([]);
    expect(() => drawExamples("<!-- example: examples/x/nope.json -->\n```json\n{}\n```\n", { root })).toThrow(/does not exist/);
    expect(() => drawExamples("<!-- example: examples/x/a.json#/nope -->\n```json\n{}\n```\n", { root })).toThrow(/points at nothing/);
  });
  it("every example marker of a page points at a real value, printed the way formatJson prints it", () => {
    for (const p of PAGES) {
      const md = readFileSync(join(SITE, p), "utf8");
      if (!md.includes("<!-- example:")) continue;
      for (const d of drawExamples(md, { source: p, strict: false }).drawn)
        if (/\.json$/.test(d.path) && !(d.pointer === "#" && d.path.startsWith("docs-site/.generated/"))) expect(d.body, `${p}: ${d.path}${d.pointer}`).toBe(formatJson(pointer(JSON.parse(read(d.path)), d.pointer.slice(1))));
    }
  });
});

describe("the built site", () => {
  let out: string;
  const html: Record<string, string> = {};
  beforeAll(() => {
    out = mkdtempSync(join(tmpdir(), "docs-site-dist-"));
    // VitePress fails the build on a dead internal link (ignoreDeadLinks is off).
    execFileSync(process.execPath, [join(ROOT, "node_modules/vitepress/bin/vitepress.js"), "build", "docs-site", "--outDir", out],
      { cwd: ROOT, stdio: "pipe", env: { ...process.env, VITE_CONFIG_NATIVE_IGNORE_WARNING: "true" } });
    for (const f of walk(out, (n: string) => n.endsWith(".html"))) html[f] = readFileSync(join(out, f), "utf8");
  }, 120_000);
  afterAll(() => out && rmSync(out, { recursive: true, force: true }));

  const target = (path: string) => {
    const p = decodeURI(path).replace(/^\//, "");
    return [p, `${p}.html`, `${p.replace(/\/$/, "")}/index.html`, p === "" ? "index.html" : ""].find(c => c && existsSync(join(out, c)) && !c.endsWith("/"));
  };
  // Addresses Cloudflare redirects with a wildcard (public/_redirects): the French address of an English-only page.
  const splats = [...readFileSync(join(SITE, "public/_redirects"), "utf8").matchAll(/^(\/\S*)\*\s+(\/\S*):splat\s+30[12]$/gm)].map(m => [m[1], m[2]]);
  const redirected = (path: string) => { const r = splats.find(([from]) => path.startsWith(from)); return r ? r[1] + path.slice(r[0].length) : path; };
  const links = (file: string) => [...html[file].matchAll(/\shref="([^"]+)"/g)].map(m => m[1]).filter(h => !/^(https?:|mailto:|data:)/.test(h))
    .map(h => { const [path, hash] = h.split("#"); return { href: h, hash, abs: path === "" ? `/${file}` : path.startsWith("/") ? path : `/${join(dirname(file), path)}` }; });

  it("has the homes, the quickstart and the reference in both languages", () => {
    for (const p of ["index.html", "fr/index.html", "charts/quickstart.html", "fr/charts/quickstart.html", "start/install.html", "reference/errors.html", "fr/reference/errors.html", "reference/advanced/core-api/steps-checks.html", "404.html"])
      expect(html[p], p).toBeDefined();
    expect(html["index.html"]).toMatch(/<html lang="en"/);
    expect(html["fr/index.html"]).toMatch(/<html lang="fr"/);
  });

  /** A path of another space (/world/..., /company/...): those are checked against that space's pages below. */
  const other = (abs: string) => spaceOfPath(abs).id !== "docs";

  it("every internal link and anchor resolves to a built page", () => {
    const dead: string[] = [];
    let checked = 0;
    for (const file of Object.keys(html)) for (const l of links(file).filter(l => !other(l.abs))) {
      const t = target(redirected(l.abs.replace(/\.html$/, "")));
      checked++;
      if (!t) { dead.push(`${file} -> ${l.href}`); continue; }
      if (l.hash && t.endsWith(".html") && !readFileSync(join(out, t), "utf8").includes(`id="${l.hash}"`)) dead.push(`${file} -> ${l.href} (no anchor)`);
    }
    expect(dead).toEqual([]);
    expect(checked).toBeGreaterThan(1000);
    expect(target("/reference/no-such-page")).toBeUndefined();
  });

  it("no orphan: every page is at most two clicks from the home page", () => {
    const seen = new Set(["index.html", "fr/index.html"]);
    let frontier = [...seen];
    for (let depth = 0; depth < 2; depth++) {
      const next: string[] = [];
      for (const f of frontier) for (const l of (html[f] ? links(f) : [])) { const t = target(l.abs.replace(/\.html$/, "")); if (t?.endsWith(".html") && !seen.has(t)) { seen.add(t); next.push(t); } }
      frontier = next;
    }
    expect(Object.keys(html).filter(f => !seen.has(f) && f !== "404.html" && !f.startsWith("_"))).toEqual([]);
  });

  it("a link to another space is a path of the site that leads to one of its pages and its anchor; none is a full address of the site", () => {
    const bad: string[] = [];
    let n = 0;
    for (const [file, page] of Object.entries(html)) {
      // The page from its source, and its #anchor among the ids that page publishes (links.mjs).
      for (const l of links(file).filter(l => other(l.abs))) { n++; const why = unresolved(redirected(l.abs) + (l.hash ? `#${l.hash}` : "")); if (why) bad.push(`${file} -> ${l.href} (${why})`); }
      for (const [, href] of page.matchAll(/<a\b[^>]*\shref="(https:\/\/(?:docs|world)\.altasystem\.ai[^"]*)"/g)) bad.push(`${file} -> ${href} (a path, not an address)`);
    }
    expect(bad).toEqual([]);
    expect(n).toBeGreaterThan(Object.keys(html).length * (SPACES.length - 1));
  });

  it("the top bar has the product switcher, with every space and this one marked, in each language; no other line of the home leads to a product", () => {
    for (const [file, lang] of [["index.html", "en"], ["fr/index.html", "fr"]] as const) {
      const nav = html[file].slice(html[file].indexOf('class="alta-spaces"'));
      for (const s of SPACES as { base: string; name: Record<string, string> }[]) expect(nav, file).toMatch(new RegExp(`href="${s.base}${lang === "fr" ? "fr/" : ""}"[^>]*>[\\s\\S]*?${s.name[lang]}`));
      expect(nav).toMatch(new RegExp(`class="alta-spaces-link is-current" href="/${lang === "fr" ? "fr/" : ""}" aria-current="true"`));
    }
    expect(html["index.html"]).not.toMatch(/Building for Alta World/);
    expect(html["fr/index.html"]).not.toMatch(/Tu crées pour Alta World/);
    expect(html["index.html"]).not.toContain("alta-space-accent");
  });

  it("the landing's terminal is on the home pages only, never behind the docs' text", () => {
    for (const [f, page] of Object.entries(html)) expect(page.includes('class="alta-term"'), f).toBe(f === "index.html" || f === "fr/index.html");
  });

  it("links to the repository point at its main branch (or at a release of the app), and no page loads anything from a third party", () => {
    for (const [file, page] of Object.entries(html)) {
      for (const [, href] of page.matchAll(/href="(https:\/\/github\.com[^"]*)"/g))
        expect(href, file).toMatch(/^https:\/\/github\.com\/altasystem-ai\/alta(\/(blob|tree|edit)\/main\/[\w./-]+|\/issues\/new\?.*|\/releases(\/latest|\/tag\/v\d+\.\d+\.\d+)?)?$/);
      expect([...page.matchAll(/<(?:script|link|img)[^>]+(?:src|href)="(https?:[^"]+)"/g)].map(m => m[1]), file).toEqual([]);
    }
  });

  it("for agents: every page has its Markdown, clean of components, and llms.txt lists every public page", () => {
    const pages = Object.keys(html).filter(f => f !== "404.html" && !f.startsWith("_"));
    const llms = readFileSync(join(out, "llms.txt"), "utf8");
    const frLlms = readFileSync(join(out, "fr/llms.txt"), "utf8");
    for (const f of pages) {
      const md = f.replace(/\.html$/, ".md");
      expect(existsSync(join(out, md)), md).toBe(true);
      const text = readFileSync(join(out, md), "utf8");
      expect(text, md).toMatch(/^# /m);
      expect(text, md).not.toMatch(/<(Steps|Step|Prereqs|TryIt|NextSteps|ErrorRef|Callout|FieldTable|BeforeAfter|template)\b|<!-- example:|\(drawn from|\(tiré d/);
      if (!f.startsWith("reference/advanced/") && !f.startsWith("fr/reference/advanced/")) expect(f.startsWith("fr/") ? frLlms : llms, md).toContain(`https://docs.altasystem.ai/${md})`);
    }
    expect(readFileSync(join(out, "llms-full.txt"), "utf8")).toContain("# Your first chart in 5 minutes");
    expect(html["charts/quickstart.html"]).toContain('class="alta-copypage"');
  });
});

describe("the theme", () => {
  const tokens = readFileSync(join(SITE, ".vitepress/theme/tokens.css"), "utf8");
  const css = ["tokens", "reading", "code", "home", "components"].map(n => readFileSync(join(SITE, `.vitepress/theme/${n}.css`), "utf8")).join("\n");
  const block = (sel: string) => tokens.slice(tokens.indexOf(`${sel} {`), tokens.indexOf("}", tokens.indexOf(`${sel} {`)));
  const hex = (scope: string, name: string) => block(scope).match(new RegExp(`--${name}: (#[0-9a-f]{6})`))![1];
  const lum = (h: string) => {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

  it("each product space's accent reads at WCAG AA (4.5:1) on every surface of its mode, and so does its hover colour", () => {
    for (const s of SPACES as { id: string; accent: Record<string, string> | null }[]) {
      if (!s.accent) continue;
      for (const [scope, keys] of [[":root", ["light", "lightHover"]], [".dark", ["dark", "darkHover"]]] as const)
        for (const k of keys) for (const bg of ["alta-bg", "alta-bg2", "alta-panel"]) expect(contrast(s.accent[k], hex(scope, bg)), `${s.id} ${k} on ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
    expect((SPACES as { base: string; accent: unknown }[])[0].accent).toBeNull();
  });

  it("takes Alta's brand: pure black in dark mode, a light-blue accent", () => {
    expect(hex(".dark", "alta-bg")).toBe("#000000");
    expect(hex(".dark", "alta-link")).toBe(hex(":root", "alta-blue"));
    expect(hex(":root", "alta-bg")).toBe("#ffffff");
  });

  for (const scope of [":root", ".dark"]) it(`${scope === ":root" ? "light" : "dark"} mode: every text colour reads at WCAG AA (4.5:1) on every surface, and in the code panel`, () => {
    for (const t of ["alta-ink", "alta-soft", "alta-muted", "alta-link", "alta-code-inline-ink"])
      for (const bg of ["alta-bg", "alta-bg2", "alta-panel"]) expect(contrast(hex(scope, t), hex(scope, bg)), `${t} on ${bg}`).toBeGreaterThanOrEqual(4.5);
    expect(contrast(hex(scope, "alta-code-inline-ink"), hex(scope, "alta-code-inline-bg")), "inline code").toBeGreaterThanOrEqual(4.5);
    for (const t of ["alta-code-ink", "alta-code-muted", "alta-code-prompt"])
      for (const bg of ["alta-code-bg", "alta-code-head"]) expect(contrast(hex(":root", t), hex(scope, bg)), `${t} on ${bg}`).toBeGreaterThanOrEqual(4.5);
  });

  it("body text is 17 px at weight 400 or more, inline code is not the link colour", () => {
    expect(css).toMatch(/\.vp-doc \{ font-size: 17px;/);
    expect(css).not.toMatch(/font-weight: 300/);
    expect(css).toMatch(/:not\(pre\) > code \{[^}]*color: var\(--alta-code-inline-ink\)/);
  });

  it("moves only when the reader allows it", () => {
    for (const name of ["alta-line", "alta-blink"]) {
      const at = css.indexOf(`animation: ${name}`);
      expect(at, name).toBeGreaterThan(-1);
      expect(css.lastIndexOf("@media (prefers-reduced-motion: no-preference)", at), name).toBeGreaterThan(-1);
    }
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)[^}]*animation: none !important/);
    expect(readFileSync(join(SITE, ".vitepress/theme/components/HeroTerminal.vue"), "utf8")).toContain('aria-hidden="true"');
  });
});

describe("deployment", () => {
  it("is prepared for docs.altasystem.ai, the spaces assembled, and run by nothing in the repo; old addresses redirect", () => {
    const toml = readFileSync(join(SITE, "wrangler.toml"), "utf8");
    expect(toml).toContain(DOCS_URL.replace("https://", ""));
    expect(toml).not.toMatch(/redirect \/docs/);
    expect(toml).not.toMatch(/account_id|routes?\s*=/);
    expect(Object.values(JSON.parse(read("package.json")).scripts).join(" ")).not.toMatch(/wrangler|deploy/);
    const redirects = readFileSync(join(SITE, "public/_redirects"), "utf8");
    for (const old of ["/guides/quetes", "/reference/alta-game-0.2", "/reference/GAPS", "/reference/api/*"]) expect(redirects).toContain(old);
    expect(redirects).toMatch(/^\/fr\/reference\/advanced\/specs\/\*\s+\/reference\/advanced\/specs\/:splat\s+302$/m);
    // Every 301 leads to a page of the site (of this space or of another), by its path: the spaces share one origin.
    for (const [, to] of redirects.matchAll(/^\S+\s+(\/\S*)\s+301$/gm)) if (!to.includes(":splat")) expect(sourceOf(to), to).toBeDefined();
    expect(redirects).not.toMatch(/^\S+\s+https?:/m);
    // Every page that moved to the World space: a 301 from its old path (and its French one) to its path there.
    for (const [from, to] of MOVED as [string, string][]) {
      const fr = !EN_ONLY_MOVED.test(from);
      for (const [f, t] of [[from, to], ...(fr ? [[`/fr${from}`, `/fr${to}`]] : [])]) {
        expect(redirects, f).toMatch(new RegExp(`^${f.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}\\s+${(WORLD_PATH + t).replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}\\s+301$`, "m"));
        expect(existsSync(join(SITE, f.replace(/\/$/, "/index").replace(/^\//, "") + ".md")), `${f} still in docs-site`).toBe(false);
      }
    }
  });
});
