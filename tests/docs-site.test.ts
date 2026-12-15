// The developer docs (docs-site/, plan docs/DOCS-V2.md): generated pages are fresh, every code block is drawn from a
// file, the site builds with no dead link and no orphan page, published pages speak to authors (no internal jargon),
// every page declares its type, inline code shows what the page wrote, and the theme reads well in both modes. For
// agents: every page has its Markdown twin (its links lead to Markdown), names it in its head, llms.txt opens with the
// rules and the pages asked most, each section has its whole file, the 404 page lists the pages most often wanted,
// guessed addresses redirect. The audit (docs-site/scripts/audit.mjs) reads each check where the site applies it,
// and no generator writes a description longer than a search result shows. No network.
// This is the global space of the documentation; the product spaces (docs-world/, docs-company/) have the same
// guarantees in tests/docs-spaces.test.ts. A link from this space to another is checked here against its pages.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import type { AddressInfo } from "node:net";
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
import { DESC_MAX, descriptionFromLead, drawExamples, formatJson, frontDescription, pointer, segments, shortDescription, sourceOf, walk } from "../docs-site/scripts/lib.mjs";
// @ts-ignore
import { WORDS, audit } from "../docs-site/scripts/audit.mjs";
// @ts-ignore
import { unresolved } from "../docs-site/scripts/links.mjs";
// @ts-ignore
import { DOCS_URL, GUESSED, MOVED, EN_ONLY_MOVED, ORIGIN, SPACES, WORLD_PATH, repointMoved, spaceOfPath } from "../docs-site/scripts/sites.mjs";
// @ts-ignore
import { LLMS_SITES, agentLink, sectionFile, sizeClass, twinOf } from "../docs-site/scripts/llms.mjs";
// @ts-ignore
import { start } from "../docs-site/scripts/preview.mjs";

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

describe("for agents: the index (docs-site/scripts/llms.mjs)", () => {
  const docs = LLMS_SITES.docs as { summary: string; instructions: (string | string[])[]; asked: [string, string][]; first: string[]; sections: [string, RegExp, string?][] };

  it("the rules llms.txt gives an agent are facts of the CLI: every command and option they name is in `alta help --json`", () => {
    interface Cmd { verb: string; usage: string; summary: string; options: { name: string }[] }
    const help: { commands: Cmd[] } = JSON.parse(execFileSync(process.execPath, [join(ROOT, "tools/cli/bin/alta.mjs"), "help", "--json"], { cwd: ROOT, encoding: "utf8" }));
    const cmd = (verb: string) => help.commands.find(c => c.verb === verb)!;
    const rules = docs.instructions.flat().join("\n");
    const named = [...rules.matchAll(/`alta ([a-z]+)([^`]*)`/g)];
    expect(new Set(named.map(m => m[1]))).toEqual(new Set(["chart", "lint", "template", "install", "help"]));
    for (const [span, verb, rest] of named) {
      // `alta help --json` is the command this test has just read.
      if (verb === "help") { expect(rest.trim()).toBe("--json"); continue; }
      expect(cmd(verb), span).toBeDefined();
      for (const [, o] of rest.matchAll(/--([a-z-]+)/g)) expect(cmd(verb).options.map(x => x.name), span).toContain(o);
    }
    // What each rule says of a command, in the command's own words.
    expect(cmd("chart").usage).toMatch(/^alta chart new <dir> \[--kind <kind>\]/);
    expect(cmd("chart").summary).toMatch(/kinds: agent,/);
    expect(cmd("template").summary).toContain("read only");
    expect(cmd("install").summary).toMatch(/prints the plan; with --yes, runs each change/);
    expect(cmd("install").options.map(x => x.name)).toContain("yes");
    // `alta lint` prints the fix of each rule, and refuses a secret written in a chart.
    for (const r of RULES) expect(r.fix, r.id).toBeTruthy();
    expect(RULES.find(r => r.id === "chart.value-secret")?.fix).toMatch(/never a secret/);
    expect(read("tools/cli/src/check.ts")).toContain("fix: ${r.fix");
    // Each rule is said once, as a thing to do or not to do, and none presents the owner's agreement as a feature.
    const list = docs.instructions.find(Array.isArray) as string[];
    expect(list.length).toBe(7);
    for (const what of [/alta chart new/, /alta lint/, /field, an executor, a check type or a repair kind/, /alta template/, /--yes/, /--json/, /secret/])
      expect(list.filter(l => what.test(l)).length, String(what)).toBeGreaterThanOrEqual(1);
  });

  it("names pages that exist: the pages that lead a section, and at least four of the pages asked most", () => {
    expect(docs.first.filter(f => !existsSync(join(SITE, f)))).toEqual([]);
    expect(new Set(docs.first).size).toBe(docs.first.length);
    expect(docs.asked.filter(([, f]) => existsSync(join(SITE, f))).map(([, f]) => f)).toEqual(expect.arrayContaining(["start/quickstart.md", "reference/cli/index.md", "reference/standards/chart.md", "reference/errors.md"]));
    // The summary says what is true today (the brief of the docs: an open standard, a Mac app, Linux in alpha).
    expect(docs.summary).toMatch(/open standard \(`alta\.chart\/0\.1`\)/);
    expect(docs.summary).toContain(`Node ${JSON.parse(read("tools/cli/package.json")).engines.node.replace(">=", "")} or later`);
    expect(docs.summary).not.toMatch(/open source|marketplace/i);
  });

  it("a link of a Markdown page leads to the Markdown of the page it names, its anchor kept; anything else keeps its address", () => {
    expect(twinOf("/start/quickstart")).toBe(`${ORIGIN}/start/quickstart.md`);
    expect(twinOf("/charts/")).toBe(`${ORIGIN}/charts/index.md`);
    expect(twinOf("/reference/errors#chart-id")).toBe(`${ORIGIN}/reference/errors.md#chart-id`);
    expect(twinOf("/world/quickstart#x")).toBe(`${ORIGIN}/world/quickstart.md#x`);
    for (const none of ["/fr/start/quickstart", "/no-such-page", "/llms.txt", "/logo.svg"]) expect(twinOf(none), none).toBeUndefined();
    // From a page: a path, an address of the site, a relative link, a link of another space.
    expect(agentLink("/charts/concepts/proofs#alive", "start/quickstart.md", "docs")).toBe(`${ORIGIN}/charts/concepts/proofs.md#alive`);
    expect(agentLink(`${ORIGIN}/reference/cli/lint`, "quickstart.md", "world")).toBe(`${ORIGIN}/reference/cli/lint.md`);
    expect(agentLink("alta-index-0.1#files", "reference/advanced/specs/alta-chart-0.1.md", "docs")).toBe(`${ORIGIN}/reference/advanced/specs/alta-index-0.1.md#files`);
    expect(agentLink("./", "reference/advanced/specs/alta-chart-0.1.md", "docs")).toBe(`${ORIGIN}/reference/advanced/specs/index.md`);
    expect(agentLink("/guides/", "index.md", "world")).toBe(`${ORIGIN}/world/guides/index.md`);
    expect(agentLink("/logo.svg", "index.md", "docs")).toBe(`${ORIGIN}/logo.svg`);
    for (const kept of ["#usage", "https://github.com/altasystem-ai/alta", "mailto:security@altasystem.ai"]) expect(agentLink(kept, "index.md", "docs")).toBe(kept);
  });

  it("says how a file's size reads to a tool that cuts long answers", () => {
    expect([1, 14_000, 14_001, 32_000, 32_001].map(sizeClass)).toEqual(["small", "small", "medium", "medium", "large"]);
    expect(docs.sections.map(sectionFile)).toEqual(["llms-start.txt", "llms-charts.txt", "llms-store.txt", "llms-extend.txt", "llms-reference.txt"]);
    expect(sectionFile(["Build worlds", /./])).toBe("llms-build-worlds.txt");
  });
});

describe("the docs audit (docs-site/scripts/audit.mjs, docs/oss/DOCS-AUDIT.md)", () => {
  interface Row { page: string; type: string; score: number; of: number; failed: string[]; description?: number; register?: string[] }
  const rows = audit() as Row[];

  it("scores every hand-written English page of the global space, and each check it applies has its row in the checklist", () => {
    expect(rows.length).toBeGreaterThan(100);
    expect(rows.filter(r => r.page.startsWith("fr/") || ADVANCED.test(r.page))).toEqual([]);
    const checks = [...new Set([...read("docs-site/scripts/audit.mjs").matchAll(/\bchecks\.(\w+) = /g)].map(m => m[1]))];
    expect(checks.sort()).toEqual(["command", "desc", "fr", "lead", "meta", "next", "output", "register", "type", "words"]);
    const doc = read("docs/oss/DOCS-AUDIT.md");
    const checklist = doc.slice(doc.indexOf("## The checklist"));
    for (const c of checks) expect(checklist, c).toMatch(new RegExp(`^\\| \`${c}\` \\| \\(?[a-z]`, "m"));
    for (const r of rows) expect(r.failed.length, r.page).toBe(r.of - r.score);
  });

  it("meta: the description is read where the site sets it (the front matter, else the page's lead), and no page is without one", () => {
    // The site takes the lead in transformPageData (shared.ts, which every space's config takes), with the function the audit reads.
    const shared = read("docs-site/.vitepress/shared.ts");
    expect(shared).toMatch(/import \{ descriptionFromLead as leadOf[^}]*\} from "\.\.\/scripts\/lib\.mjs"/);
    expect(shared.slice(shared.indexOf("export const transformPageData"))).toMatch(/const d = descriptionFromLead\(/);
    for (const config of SPACES.map((sp: { dir: string }) => `${sp.dir}/.vitepress/config.mts`)) expect(read(config), config).toMatch(/\btransformPageData\b/);
    expect(descriptionFromLead("---\ntitle: X\n---\n# X\n\nWhat the page gives, in a [sentence](/x) with `code`.\n\n## Then\n")).toBe("What the page gives, in a sentence with code.");
    expect(descriptionFromLead("# X\n\n```sh\nalta lint\n```\n")).toBeUndefined();
    expect(rows.filter(r => r.failed.includes("meta")).map(r => r.page)).toEqual([]);
  });

  it("desc: a description is at most what a search result shows whole, and a generator cuts its own at the end of a clause", () => {
    expect(DESC_MAX).toBe(160);
    // No page a generator writes is over, in any space and in both languages: the lead keeps the whole sentence.
    let seen = 0;
    for (const sp of SPACES as { dir: string }[]) for (const f of walk(join(ROOT, sp.dir), (n: string) => n.endsWith(".md")) as string[]) {
      if (/^(scripts|public|\.vitepress|node_modules)\//.test(f)) continue;
      const md = readFileSync(join(ROOT, sp.dir, f), "utf8");
      if (!/^---\n(?:.*\n)*?type: "/.test(md) && !/(^|\/)troubleshooting\.md$/.test(f)) continue;
      const d = frontDescription(md) as string | undefined;
      if (d === undefined) continue;
      seen++;
      expect(d.length, `${sp.dir}/${f}: ${d}`).toBeLessThanOrEqual(DESC_MAX);
    }
    expect(seen).toBeGreaterThan(100);
    // The cut: nothing when the text fits; else the last sentence that fits, else the last clause, never inside brackets.
    expect(shortDescription("One sentence that fits.")).toBe("One sentence that fits.");
    const list = "The one drawer of the System view (provisional): a chart or an object, its sync and health with the reason, its last repair, its action, and links to where it comes from and what it holds.";
    expect(shortDescription(list)).toBe("The one drawer of the System view (provisional): a chart or an object, its sync and health with the reason, its last repair, its action.");
    const two = `${"A first sentence of the page, long enough to count as its description. ".repeat(2)}A third one that goes over the limit of a description by a few words.`;
    expect(shortDescription(two)).toBe("A first sentence of the page, long enough to count as its description. A first sentence of the page, long enough to count as its description.");
    const bracket = "alta uninstall: runs each part's undo in reverse order, then removes the release (an agent's workspace is copied to the archive, its channels are unbound, its automations are removed, before the runtime deletes the agent).";
    expect(shortDescription(bracket)).toBe("alta uninstall: runs each part's undo in reverse order.");
    expect(frontDescription('---\ntitle: X\ndescription: "It says \\"yes\\": once."\n---\n# X\n')).toBe('It says "yes": once.');
    // A hand-written page that is over is named with its length.
    for (const r of rows.filter(r => r.failed.includes("desc"))) expect(r.description, r.page).toBeGreaterThan(DESC_MAX);
    for (const r of rows.filter(r => !r.failed.includes("desc"))) expect(r.description, r.page).toBeUndefined();
  });

  it("register: the audit names the lines of a French twin that address the reader, the errors page apart", () => {
    for (const r of rows) {
      expect(!!r.register, r.page).toBe(r.failed.includes("register"));
      for (const hit of r.register ?? []) expect(hit, r.page).toMatch(new RegExp(`^fr/${r.page.replace(/[.]/g, "\\.")}:\\d+: “[^”]+”$`));
    }
    expect(rows.find(r => r.page === "reference/errors.md")?.failed).not.toContain("register");
  });

  it("words: the public listing is the store; an address under /marketplace/ is not the word", () => {
    const [re] = (WORDS as [RegExp, string][]).find(([, use]) => use.startsWith("store"))!;
    for (const said of ["the marketplace of charts", "A Marketplace.", "one market place"]) expect(re.test(said), said).toBe(true);
    for (const address of ["link: '/marketplace/publish'", 'href="/fr/marketplace/"', "docs-site/marketplace/index.md", "gen-marketplace.mjs"]) expect(re.test(address), address).toBe(false);
    const doc = read("docs/oss/DOCS-AUDIT.md");
    expect(doc).toMatch(/\| store \(the public listing of charts/);
    expect(doc).toMatch(/\| charts repository, repository \(what anyone can host\)/);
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

  it("has the home, the quickstart and the reference in English, and no French page (out of the build for now)", () => {
    for (const p of ["index.html", "start/quickstart.html", "start/install.html", "reference/errors.html", "reference/advanced/core-api/steps-checks.html", "404.html"])
      expect(html[p], p).toBeDefined();
    expect(html["index.html"]).toMatch(/<html lang="en"/);
    expect(Object.keys(html).filter(f => f.startsWith("fr/"))).toEqual([]);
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
    const seen = new Set(["index.html"]);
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

  it("the top bar has the product switcher, with every space and this one marked; no other line of the home leads to a product", () => {
    for (const [file, lang] of [["index.html", "en"]] as const) {
      const nav = html[file].slice(html[file].indexOf('class="alta-spaces"'));
      for (const s of SPACES as { base: string; name: Record<string, string> }[]) expect(nav, file).toMatch(new RegExp(`href="${s.base}${lang === "fr" ? "fr/" : ""}"[^>]*>[\\s\\S]*?${s.name[lang]}`));
      expect(nav).toMatch(new RegExp(`class="alta-spaces-link is-current" href="/${lang === "fr" ? "fr/" : ""}" aria-current="true"`));
    }
    expect(html["index.html"]).not.toMatch(/Building for Alta World/);
    expect(html["index.html"]).not.toContain("alta-space-accent");
  });

  it("the landing's picture of the agent is on the home page only, and says in words what it shows", () => {
    for (const [f, page] of Object.entries(html)) expect(page.includes('class="alta-orbit"'), f).toBe(f === "index.html");
    expect(html["index.html"]).toMatch(/<figure class="alta-orbit" role="img" aria-label="[^"]+"/);
  });

  it("links to the repository and to the community registry point at their main branch (or at a release of the app), and no page loads anything from a third party", () => {
    for (const [file, page] of Object.entries(html)) {
      for (const [, href] of page.matchAll(/href="(https:\/\/github\.com[^"]*)"/g))
        expect(href, file).toMatch(/^https:\/\/github\.com\/altasystem-ai\/(?:alta|registry)(\/(blob|tree|edit)\/main\/[\w./-]+|\/issues\/new\?.*|\/releases(\/latest|\/tag\/v\d+\.\d+\.\d+)?)?$/);
      expect([...page.matchAll(/<(?:script|link|img)[^>]+(?:src|href)="(https?:[^"]+)"/g)].map(m => m[1]), file).toEqual([]);
    }
  });

  it("inline code shows what the page wrote: a mark between braces is in the page, and no page shows an empty code", () => {
    // `{{name}}` between backticks is a mark of a chart's file (markdown.ts), never an expression of the page: a
    // rule of the errors page that quotes such marks shows each of them.
    const marks = RULES.filter(r => r.space !== "world").flatMap(r => [...`${r.summary} ${r.fix}`.matchAll(/`(\{\{\w+\}\})`/g)].map(m => m[1]));
    expect(marks).toContain("{{project_path}}");
    for (const mark of marks) expect(html["reference/errors.html"], mark).toContain(`<code>${mark}</code>`);
    for (const [f, page] of Object.entries(html)) expect(page.includes("<code></code>"), f).toBe(false);
    expect(read("docs-site/.vitepress/markdown.ts")).toContain('"<code v-pre"');
  });

  it("for agents: every page has its Markdown, clean of components, and llms.txt lists every public page", () => {
    const pages = Object.keys(html).filter(f => f !== "404.html" && !f.startsWith("_"));
    const llms = readFileSync(join(out, "llms.txt"), "utf8");
    for (const f of pages) {
      const md = f.replace(/\.html$/, ".md");
      expect(existsSync(join(out, md)), md).toBe(true);
      const text = readFileSync(join(out, md), "utf8");
      expect(text, md).toMatch(/^# /m);
      expect(text, md).not.toMatch(/<(Steps|Step|Prereqs|TryIt|NextSteps|ErrorRef|Callout|FieldTable|BeforeAfter|template)\b|<!-- example:|\(drawn from|\(tiré d/);
      if (!f.startsWith("reference/advanced/")) expect(llms, md).toContain(`https://docs.altasystem.ai/${md})`);
    }
    expect(readFileSync(join(out, "llms-full.txt"), "utf8")).toContain("# Quickstart");
    expect(html["start/quickstart.html"]).toContain('class="alta-copypage"');
  });

  it("for agents: a link of a Markdown page to a page of the docs leads to its Markdown, with its anchor; an agent that reads Markdown stays in Markdown", () => {
    const bad: string[] = [];
    let twins = 0, anchors = 0;
    for (const md of walk(out, (n: string) => n.endsWith(".md"))) {
      // The prose only: a code block may show a link as an example.
      const prose = segments(readFileSync(join(out, md), "utf8")).map((s: any) => s.prose ?? "").join("\n").replace(/`[^`\n]*`/g, "");
      for (const [, href] of prose.matchAll(/(?:\]\(|\shref=")([^)\s"]+)/g)) {
        // No link is left as a path or a relative link: each is a whole address, or an anchor of the page.
        if (!/^(#|[a-z][a-z0-9+.-]*:)/i.test(href)) { bad.push(`${md} -> ${href} (not an address)`); continue; }
        if (!href.startsWith(`${ORIGIN}/`)) continue;
        const [path, hash] = href.slice(ORIGIN.length).split("#");
        // A file that is no page (a picture, llms.txt) keeps its address.
        if (/\.(?!md$)[a-z0-9]+$/i.test(path)) { if (spaceOfPath(path).id === "docs") expect(existsSync(join(out, path)), `${md} -> ${href}`).toBe(true); continue; }
        if (!path.endsWith(".md")) { bad.push(`${md} -> ${href} (a page, not its Markdown)`); continue; }
        twins++;
        if (hash) anchors++;
        // The twin is there: built here for this space, a source page for another one.
        if (spaceOfPath(path).id === "docs" ? !existsSync(join(out, path)) : !sourceOf(path)) bad.push(`${md} -> ${href} (no such Markdown)`);
        // The anchor is one the page publishes: an id of its built HTML here, of its source in another space.
        else if (hash) {
          const why = spaceOfPath(path).id === "docs" ? (html[path.slice(1).replace(/\.md$/, ".html")]?.includes(`id="${decodeURIComponent(hash)}"`) ? undefined : "no anchor") : unresolved(`${path.replace(/\.md$/, "")}#${hash}`);
          if (why) bad.push(`${md} -> ${href} (${why})`);
        }
      }
    }
    expect(bad).toEqual([]);
    expect(twins).toBeGreaterThan(1000);
    expect(anchors).toBeGreaterThan(100);
    const quickstart = readFileSync(join(out, "start/quickstart.md"), "utf8");
    expect(quickstart).toMatch(/\]\(https:\/\/docs\.altasystem\.ai\/[\w/-]+\.md(#[\w-]+)?\)/);
    expect(quickstart).not.toMatch(/\]\(\//);
  });

  it("for agents: llms.txt holds its summary, its rules and the pages asked most within its first 2,000 characters", () => {
    const llms = readFileSync(join(out, "llms.txt"), "utf8");
    const docs = LLMS_SITES.docs as { summary: string; instructions: (string | string[])[]; asked: [string, string][] };
    const top = llms.slice(0, 2000);
    expect(top.startsWith(`# Alta OS docs\n\n> ${docs.summary}\n`)).toBe(true);
    for (const rule of docs.instructions.flat()) expect(top, rule).toContain(rule);
    // Every page asked most that is written is linked there, as Markdown, and exists in the build.
    const asked = docs.asked.filter(([, f]) => existsSync(join(SITE, f)));
    expect(asked.length).toBeGreaterThanOrEqual(4);
    for (const [name, f] of asked) { expect(top, f).toContain(`[${name}](${DOCS_URL}/${f})`); expect(existsSync(join(out, f)), f).toBe(true); }
    for (const [, f] of docs.asked.filter(([, f]) => !existsSync(join(SITE, f)))) expect(llms, f).not.toContain(f);
    // Then the sections, each led by the pages to read first.
    expect(llms.indexOf("\n## Get started\n")).toBeGreaterThan(top.lastIndexOf("Pages asked most:"));
    expect(llms).toMatch(/\n## Get started\n\n- \[Quickstart\]\(https:\/\/docs\.altasystem\.ai\/start\/quickstart\.md\)/);
    expect(llms).toMatch(/\n## Reference\n\n- \[Reference\]\([^)]+\)[^\n]*\n- \[CLI\]\(https:\/\/docs\.altasystem\.ai\/reference\/cli\/index\.md\): \S/);
  });

  it("for agents: each section of llms.txt has its whole file, listed with its size, and llms-full.txt holds every page", () => {
    const llms = readFileSync(join(out, "llms.txt"), "utf8");
    const sections = [...llms.matchAll(/^## (.+)$/gm)].map(m => m[1]).filter(n => n !== "Optional");
    expect(sections).toEqual(["Get started", "Charts", "Store", "Extend", "Reference"]);
    const listed = [...llms.slice(0, llms.indexOf("\n## ")).matchAll(/^- \[([^\]]+)\]\(https:\/\/docs\.altasystem\.ai\/(llms-[\w-]+\.txt)\): (\d+) KB, (small|medium|large)$/gm)];
    expect(listed.map(m => m[2])).toEqual(["llms-start.txt", "llms-charts.txt", "llms-store.txt", "llms-extend.txt", "llms-reference.txt", "llms-full.txt"]);
    expect(listed.map(m => m[1])).toEqual([...sections, "Every page"]);
    let sum = 0;
    for (const [, name, file, kb, size] of listed) {
      const text = readFileSync(join(out, file), "utf8");
      expect(size, file).toBe(sizeClass(text.length));
      expect(Math.abs(Buffer.byteLength(text) / 1024 - Number(kb)), file).toBeLessThanOrEqual(1);
      // Every page the index lists under the section is in the section's file, under the address of its Markdown.
      if (file === "llms-full.txt") { expect(text.length).toBeGreaterThan(sum * 0.98); continue; }
      sum += text.length;
      const block = llms.slice(llms.indexOf(`\n## ${name}\n`)).split(/\n## /)[1];
      const pages = [...block.matchAll(/^- \[[^\]]+\]\((https:[^)]+\.md)\)/gm)].map(m => m[1]);
      expect(pages.length, name).toBeGreaterThan(3);
      for (const page of pages) expect(text, `${file}: ${page}`).toContain(`<!-- ${page} -->\n`);
      expect([...text.matchAll(/^<!-- https:[^ ]+ -->$/gm)].length, file).toBe(pages.length);
    }
    expect(readFileSync(join(out, "llms-start.txt"), "utf8")).toMatch(/^# Alta OS docs: Get started\n[\s\S]*?<!-- https:\/\/docs\.altasystem\.ai\/start\/quickstart\.md -->\n# Quickstart\n/);
    const full = readFileSync(join(out, "llms-full.txt"), "utf8");
    for (const f of Object.keys(html).filter(f => f !== "404.html" && !f.startsWith("_") && !f.startsWith("reference/advanced/"))) expect(full, f).toContain(`<!-- ${DOCS_URL}/${f.replace(/\.html$/, ".md")} -->`);
  });

  it("for agents: every page names its Markdown twin and llms.txt in its head, by a path of the site", () => {
    const twin = (page: string) => [...page.matchAll(/<link rel="alternate" type="text\/markdown" href="([^"]+)">/g)].map(m => m[1]);
    for (const [f, page] of Object.entries(html)) {
      expect(page.slice(0, page.indexOf("</head>")), f).toContain('<link rel="llms-txt" type="text/plain" href="/llms.txt"');
      // The 404 page has no twin: the address it answers is not a page.
      expect(twin(page), f).toEqual(f === "404.html" ? [] : [`/${f.replace(/\.html$/, ".md")}`]);
      if (f !== "404.html" && !f.startsWith("_")) expect(existsSync(join(out, twin(page)[0])), f).toBe(true);
    }
    expect(twin(html["charts/index.html"])).toEqual(["/charts/index.md"]);
    expect(existsSync(join(out, "llms.txt"))).toBe(true);
  });

  it("the 404 page keeps the host's 404 status and lists, in its own HTML, the pages a lost reader or agent most likely wanted; guessed addresses redirect", async () => {
    // The page as an agent gets it, with no script run: the list is in the HTML, before the empty app.
    const page = html["404.html"];
    const block = /<div id="alta-404-static" class="alta-notfound">([\s\S]*?)<\/div>\s*<div id="app"><\/div>/.exec(page)?.[1] ?? "";
    expect(block).toContain("Page not found");
    const wanted = [["/start/quickstart", "Quickstart"], ["/start/install", "Install the CLI"], ["/reference/cli/", "CLI reference"], ["/reference/errors", "Errors"], ["/llms.txt", "llms.txt"]];
    for (const [href, text] of wanted) expect(block, href).toContain(`<a href="${href}">${text}</a>`);
    // The glossary is listed the day its page is written (shared.ts, lostPages), never as a dead link.
    expect(block.includes('<a href="/reference/glossary">Glossary</a>')).toBe(existsSync(join(SITE, "reference/glossary.md")));
    expect(page).not.toMatch(/http-equiv="refresh"/i);
    // The same words in the theme's component, in English and in French, for a browser.
    const words = read("docs-site/.vitepress/theme/not-found.ts");
    for (const w of ["Page not found", "Page introuvable", "The pages asked for most", "Les pages les plus demandées"]) expect(words).toContain(w);
    expect(read("docs-site/.vitepress/theme/Layout.vue")).toContain("<template #not-found><NotFound /></template>");
    // Served as the host serves it (docs-site/scripts/preview.mjs): 404 for an address that leads nowhere, with that page.
    const server = start({ port: 0, root: out, quiet: true });
    await new Promise(r => server.once("listening", r));
    const at = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    try {
      const get = (p: string) => fetch(at + p, { redirect: "manual" });
      for (const missing of ["/no-such-page", "/start/no-such-page", "/start/quickstart-old.md"]) {
        const r = await get(missing);
        expect(r.status, missing).toBe(404);
        expect(await r.text(), missing).toContain('<a href="/start/quickstart">Quickstart</a>');
      }
      // Each guessed address: one 301, to a page (or a file) the build wrote, served with 200.
      for (const [from, to, md] of (GUESSED as [string, string, string][]).filter(([, to]) => sourceOf(to))) for (const [f, t] of [[from, to], [`${from}.md`, md]]) {
        const r = await get(f);
        expect([r.status, r.headers.get("location")], f).toEqual([301, t]);
        const then = await get(t);
        expect(then.status, `${f} -> ${t}`).toBe(200);
        if (t.endsWith(".md") || t.endsWith(".txt")) expect(then.headers.get("content-type"), t).toMatch(/^text\/(markdown|plain)/);
      }
      expect((await get("/quickstart")).headers.get("location")).toBe("/start/quickstart");
    } finally { server.close(); }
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
    for (const m of css.matchAll(/animation: (?!none)[\w-]+/g)) expect(css.lastIndexOf("@media (prefers-reduced-motion: no-preference)", m.index), m[0]).toBeGreaterThan(-1);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)[^}]*animation: none !important/);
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
    // (Or to llms.txt, the index the build writes for agents.)
    for (const [, to] of redirects.matchAll(/^\S+\s+(\/\S*)\s+301$/gm)) if (!to.includes(":splat") && to !== "/llms.txt") expect(sourceOf(to), to).toBeDefined();
    expect(redirects).not.toMatch(/^\S+\s+https?:/m);
    // The addresses a reader or an agent guesses lead to the page of the global space each one means, in one step, and
    // so does the Markdown form of each. `/quickstart` is the quickstart of this space, not a page that moved.
    const line = (from: string, to: string) => new RegExp(`^${from.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}\\s+${to.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}\\s+301$`, "m");
    const sources = new Set([...redirects.matchAll(/^(\/\S*)\s+\/\S*\s+30[12]$/gm)].map(m => m[1]));
    for (const guess of ["/quickstart", "/install", "/cli", "/api", "/errors", "/glossary", "/faq", "/getting-started", "/get-started", "/docs", "/search"]) expect((GUESSED as string[][]).map(g => g[0]), guess).toContain(guess);
    for (const [from, to, md] of GUESSED as [string, string, string][]) {
      // A page still to be written has no line yet (a 301 to nothing is worse than a 404 that lists the pages).
      if (!sourceOf(to)) { expect(sources.has(from), `${from}: ${to} is not written yet`).toBe(false); continue; }
      expect(sourceOf(to).space, to).toBe("docs");
      expect(redirects, from).toMatch(line(from, to));
      expect(redirects, `${from}.md`).toMatch(line(`${from}.md`, md));
      expect(md === "/llms.txt" || sourceOf(md)?.file === sourceOf(to).file, md).toBe(true);
      for (const t of [to, md]) expect(sources.has(t), `${from} -> ${t} is a chain`).toBe(false);
      expect(existsSync(join(SITE, `${from.slice(1)}.md`)) || existsSync(join(SITE, from.slice(1), "index.md")), `${from} is a page`).toBe(false);
    }
    expect(redirects).toMatch(line("/fr/quickstart", "/fr/start/quickstart"));
    expect((MOVED as string[][]).map(m => m[0])).not.toContain("/quickstart");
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
