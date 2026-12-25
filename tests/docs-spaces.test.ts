// The product spaces of the documentation (every entry of SPACES in docs-site/scripts/sites.mjs but the global one:
// docs-world/, docs-company/, and the next product's folder), each with the guarantees of the global space
// (tests/docs-site.test.ts): the pages it generates are fresh, no published anchor disappears, every page declares its
// type and has its French twin, its French addresses the reader as its tone says (nobody, in a neutral space: the
// global space is held to it here too), no internal jargon, the space builds under its base with no dead link (to its
// own pages and to the other spaces') and no orphan page, every page has its Markdown for agents (its links lead to
// Markdown, its head names it and llms.txt, the 404 page lists the pages most often wanted), the top bar has the
// product switcher and the space's accent. Then the assembled site: one folder, one deployment note, one preview. No
// network.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
// @ts-ignore: plain ESM scripts of the docs
import { generateWorld } from "../docs-site/scripts/gen-reference.mjs";
// @ts-ignore
import { REGISTER_SKIP, TU, VOUS, addressed, drawExamples, formatJson, pointer, secondPerson, segments, sourceOf, walk } from "../docs-site/scripts/lib.mjs";
// @ts-ignore
import { anchorsOfMarkdown, deadLinks, slugify, unresolved } from "../docs-site/scripts/links.mjs";
// @ts-ignore
import { llmsOf, sectionFile, sizeClass } from "../docs-site/scripts/llms.mjs";
// @ts-ignore
import { ORIGIN, PRODUCTS, SPACES, WORLD_SPECS, linkTarget, spaceOfPath, urlOf } from "../docs-site/scripts/sites.mjs";
// @ts-ignore
import { assemble } from "../docs-site/scripts/build.mjs";
// @ts-ignore
import { start } from "../docs-site/scripts/preview.mjs";
import { RULES } from "../packages/sdk/src/rules";
// Both spaces' rules: World's entry registers its own.
import "../packages/sdk/src/world/index";

interface Space { id: string; dir: string; base: string; name: { en: string; fr: string }; title: string; label: string | null; langs: string[]; tone: string; accent: Record<string, string> | null; lost?: { link: string; en: string; fr: string }[] }
const ROOT = join(__dirname, "..");
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
const TYPES = ["landing", "tutorial", "guide", "concept", "reference", "index", "kit"];
const frontType = (md: string) => /^---\n[\s\S]*?\ntype: "?(\w+)"?\n[\s\S]*?---/.exec(md)?.[1];
/** The pages a space's generators write, path relative to its folder -> content (a space without one has none). */
const GENERATED: Record<string, () => Record<string, string>> = { world: () => generateWorld() };
/** The 30x wildcard lines of every space (public/_redirects, written with the space's base). */
const SPLATS = (SPACES as Space[]).flatMap(s => {
  const f = join(ROOT, s.dir, "public/_redirects");
  return existsSync(f) ? [...readFileSync(f, "utf8").matchAll(/^(\/\S*)\*\s+(\/\S*):splat\s+30[12]$/gm)].map(m => [m[1], m[2]]) : [];
});
const redirected = (path: string) => { const r = SPLATS.find(([from]) => path.startsWith(from)); return r ? r[1] + path.slice(r[0].length) : path; };
const JARGON: [RegExp, string][] = [
  [/\blots? [A-Z]\d?\b/, "lot"], [/\bPLAN(-V\d)?\b/, "plan"], [/\bGAPS?\b/, "GAPS"], [/\bG\d\d\b/, "gap id"], [/\bDX0\b/, "DX0"],
  [/\bP0[a-c]\b/, "phase"], [/\bpasse \d\b|\bpass \d\b/i, "work pass"], [/banc d'essai|test bench/i, "bench"], [/\bwave \d|\bvague \d/i, "wave"],
  [/(^|[\s`(])(core|server|tests|client)\/[\w./-]*/, "repository path"],
];
// "tu" and its forms (TU), "vous" and its forms (VOUS), and where a French page addresses its reader (secondPerson,
// addressed): docs-site/scripts/lib.mjs, which the audit's `register` check reads too.

describe("the spaces", () => {
  it("are listed once, the global space at the root, each product under its own base, with a folder that exists", () => {
    const spaces = SPACES as Space[];
    expect(spaces[0].base).toBe("/");
    expect(new Set(spaces.map(s => s.id)).size).toBe(spaces.length);
    expect(new Set(spaces.map(s => s.base)).size).toBe(spaces.length);
    for (const s of spaces) {
      expect(s.base, s.id).toMatch(/^\/([a-z]+\/)?$/);
      expect(existsSync(join(ROOT, s.dir, ".vitepress/config.mts")), s.dir).toBe(true);
      expect(["neutral", "tu", "vous"]).toContain(s.tone);
      expect(s.name.en && s.name.fr, s.id).toBeTruthy();
    }
    expect((PRODUCTS as Space[]).map(s => s.id)).toEqual(["world", "company"]);
  });

  it("a link resolves to its space: a path of another product, an address of the site, or a path of the page's own space", () => {
    expect(linkTarget("docs", "/world/guides/")).toEqual({ space: "world", path: "/world/guides/" });
    expect(linkTarget("world", "/guides/")).toEqual({ space: "world", path: "/world/guides/" });
    expect(linkTarget("world", "/company/")).toEqual({ space: "company", path: "/company/" });
    expect(linkTarget("world", `${ORIGIN}/charts/#x`)).toEqual({ space: "docs", path: "/charts/#x" });
    expect(linkTarget("company", `${ORIGIN}/fr/`)).toEqual({ space: "docs", path: "/fr/" });
    expect(linkTarget("world", "https://github.com/x")).toBeUndefined();
    expect(linkTarget("world", "#anchor")).toBeUndefined();
    expect(spaceOfPath("/world").id).toBe("world");
    expect(spaceOfPath("/worldly").id).toBe("docs");
    expect(sourceOf("/world/guides/")).toEqual({ space: "world", file: "guides/index.md" });
    expect(sourceOf("/company/fr/")).toEqual({ space: "company", file: "fr/index.md" });
    expect(sourceOf("/start/quickstart")).toEqual({ space: "docs", file: "start/quickstart.md" });
    expect(sourceOf("/world/no-such-page")).toBeUndefined();
  });

  it("the documentation addresses nobody in French, the game apart: the global space and Alta Company are neutral, Alta World says tu", () => {
    expect(Object.fromEntries((SPACES as Space[]).map(s => [s.id, s.tone]))).toEqual({ docs: "neutral", world: "tu", company: "neutral" });
  });

  it("the register check does catch the second person, in the words a reader sees, and only there", () => {
    const words = (md: string) => secondPerson(md).map((h: { word: string }) => h.word.toLowerCase());
    expect(words("Lance ton chart, puis tes tests.")).toEqual(["ton", "tes"]);
    expect(words("Si tu veux, peux-tu t'en servir ? C'est à toi.")).toEqual(["tu", "tu", "t'", "toi"]);
    expect(words("Ouvrez votre dossier : vos fichiers vous attendent.")).toEqual(["votre", "vos", "vous"]);
    // What a reader sees outside the text: the title and the description, a step's title, a next step's title and text.
    expect(words("---\ntitle: Écrire ton adaptateur\ntype: guide\ndescription: \"Pour tes agents\"\n---\n\n# Écrire un adaptateur\n")).toEqual(["ton", "tes"]);
    expect(words('<Step title="Installe ton chart" id="ton-chart">')).toEqual(["ton"]);
    expect(words("  { title: 'Écrire ton adaptateur', text: 'Pour toi.', link: '/fr/ta/page', kind: 'guide' },")).toEqual(["ton", "toi"]);
    expect(secondPerson("a\nb\nAjoute ta clé.")[0].line).toBe(3);
    // Not a code block, a code span, a link's address, another word, nor the word quoted to speak of it.
    for (const fine of ["```sh\nalta lint ./ton-chart\n```\n", "La valeur `ta_cle` et [le guide](/fr/charts/ton/guide).", "Les tests, la meta, l'état, aujourd'hui, a-t-il, tutoriel, votreNom.",
      "Le français de la doc ne dit ni « tu » ni « vous ».", "Lancer la commande, puis ouvrir le fichier.", "<!-- ton commentaire -->"]) expect(words(fine), fine).toEqual([]);
    expect(TU.test("un tutoriel")).toBe(false);
    expect([VOUS.test("voulez-vous"), VOUS.test("un rendez-vous")]).toEqual([true, false]);
    expect(REGISTER_SKIP.test("reference/errors.md")).toBe(true);
    expect(REGISTER_SKIP.test("reference/cli/index.md")).toBe(false);
  });

  it("in a neutral space no French page says tu or vous (the generated errors pages, which quote the words, left out)", () => {
    const neutral = (SPACES as Space[]).filter(s => s.tone === "neutral");
    expect(neutral.map(s => s.id)).toContain("docs");
    const hits: string[] = neutral.flatMap(s => addressed(join(ROOT, s.dir)).map((h: string) => `${s.dir}/${h}`));
    expect(hits).toEqual([]);
  });

  it("no space has a folder named after another product's base (its path would lead there)", () => {
    for (const s of SPACES as Space[]) for (const p of PRODUCTS as Space[]) if (p.id !== s.id) expect(existsSync(join(ROOT, s.dir, p.base)), `${s.dir}${p.base}`).toBe(false);
  });
});

describe.each(PRODUCTS as Space[])("the $title space ($dir, at $base)", space => {
  const SITE = join(ROOT, space.dir);
  const BASE: string = space.base;
  const URL_: string = urlOf(space.id);
  const EN_ONLY: RegExp = llmsOf(space.id).enOnly;
  /** Hand-written and generated pages of the space, relative to its folder. */
  const PAGES: string[] = walk(SITE, (n: string) => n.endsWith(".md")).filter((f: string) => !/^(public|\.vitepress|\.generated|node_modules)\//.test(f) && f !== "README.md");
  const page = (p: string) => readFileSync(join(SITE, p), "utf8");
  const prose = (p: string) => segments(page(p).replace(/^---[\s\S]*?---/, "")).map((s: any) => s.prose ?? "").join("\n")
    .replace(/<[^>]+>/g, " ").replace(/\]\([^)]*\)/g, "]").replace(/\s[\w-]+="[^"]*"/g, " ");

  describe("sources", () => {
    it("the pages its generators write regenerate with no difference (run `npm run docs:gen`); a space without a generator has no generated page", () => {
      const gen = GENERATED[space.id];
      if (!gen) { expect(PAGES.filter(p => /\ntype: "reference"\n/.test(page(p)))).toEqual([]); return; }
      const want = gen();
      for (const k of Object.keys(want)) expect(page(k), k).toBe(want[k]);
      if (space.id === "world") expect(walk(join(SITE, "reference/specs")).map((f: string) => `reference/specs/${f}`).sort()).toEqual([...WORLD_SPECS, "index"].map((s: string) => `reference/specs/${s}.md`).sort());
    });

    it("no published anchor disappears (anchors.lock.json)", async () => {
      // @ts-ignore: a plain ESM script of the docs
      const { missingAnchors } = await import("../docs-site/scripts/anchors.mjs");
      expect(existsSync(join(SITE, "anchors.lock.json"))).toBe(true);
      expect(missingAnchors(space.id)).toEqual([]);
      if (space.id === "world") expect(Object.keys(JSON.parse(page("anchors.lock.json"))).length).toBeGreaterThan(0);
    });

    it("every <ErrorRef> names a known rule", () => {
      const ids = new Set(RULES.map(r => r.id));
      for (const p of PAGES) for (const [, id] of page(p).matchAll(/<ErrorRef id="([^"]+)"/g)) expect(ids.has(id), `${p}: ${id}`).toBe(true);
    });

    it("every page declares its type", () => {
      expect(PAGES.length).toBeGreaterThan(0);
      expect(PAGES.filter(p => !TYPES.includes(frontType(page(p)) ?? ""))).toEqual([]);
    });

    it("is built in English only for now: its French pages stay in fr/, out of the build", () => {
      expect(space.langs).toEqual(["en"]);
      expect(read(`${space.dir}/.vitepress/config.mts`)).toMatch(/srcExclude: \["fr\/\*\*"/);
    });

    it(space.tone === "neutral" ? "its French addresses nobody" : `its French says "${space.tone}"`, () => {
      const fr = PAGES.filter(p => p.startsWith("fr/"));
      expect(fr.length).toBeGreaterThan(0);
      if (space.tone === "neutral") expect(addressed(SITE)).toEqual([]);
      else if (space.tone === "vous") expect(fr.filter(p => TU.test(prose(p))).map(p => `${p}: “${TU.exec(prose(p))![0]}”`)).toEqual([]);
      else expect(fr.some(p => TU.test(prose(p)))).toBe(true);
    });

    it("no internal jargon in a published page (outside the generated specifications): lots, plans, gaps, work passes, our folders", () => {
      const hits: string[] = [];
      for (const p of PAGES.filter(p => !EN_ONLY.test(p))) for (const [re, name] of JARGON) { const m = re.exec(prose(p)); if (m) hits.push(`${p}: ${name} (“${m[0].trim()}”)`); }
      expect(hits).toEqual([]);
    });

    it("every example marker of a page points at a real value, printed the way formatJson prints it", () => {
      for (const p of PAGES) {
        if (!page(p).includes("<!-- example:")) continue;
        for (const d of drawExamples(page(p), { source: p, strict: false }).drawn)
          if (/\.json$/.test(d.path) && !(d.pointer === "#" && d.path.startsWith("docs-site/.generated/"))) expect(d.body, `${p}: ${d.path}${d.pointer}`).toBe(formatJson(pointer(JSON.parse(read(d.path)), d.pointer.slice(1))));
      }
    });

    it("a link to a page of this space is a path, never its full address; no link to the old World address", () => {
      const bad: string[] = [];
      for (const p of PAGES) {
        for (const [href] of page(p).matchAll(/https:\/\/world\.altasystem\.ai[^\s)"'`]*/g)) bad.push(`${p}: ${href} (the World space is ${urlOf("world")})`);
        // A command's output (a fenced block) prints full addresses, as the command does: only the prose is a link.
        const prose = page(p).replace(/^(```+)[^\n]*\n[\s\S]*?^\1[ \t]*$/gm, "");
        for (const [href] of prose.matchAll(new RegExp(`${URL_.replace(/[.]/g, "\\.")}[^\\s)"'\`]*`, "g"))) bad.push(`${p}: ${href} (a path of this space)`);
      }
      expect(bad).toEqual([]);
    });
  });

  describe("the built space", () => {
    let out: string;
    const html: Record<string, string> = {};
    beforeAll(() => {
      out = mkdtempSync(join(tmpdir(), `docs-${space.id}-dist-`));
      // VitePress fails the build on a dead link: to a page of this space, and to another space (shared.ts, crossSpaceLink).
      execFileSync(process.execPath, [join(ROOT, "node_modules/vitepress/bin/vitepress.js"), "build", space.dir, "--outDir", out],
        { cwd: ROOT, stdio: "pipe", env: { ...process.env, VITE_CONFIG_NATIVE_IGNORE_WARNING: "true" } });
      for (const f of walk(out, (n: string) => n.endsWith(".html"))) html[f] = readFileSync(join(out, f), "utf8");
    }, 120_000);
    afterAll(() => out && rmSync(out, { recursive: true, force: true }));

    // Addresses are under the base: the built files are not.
    const target = (path: string) => {
      if (!path.startsWith(BASE) && `${path}/` !== BASE) return undefined;
      const p = decodeURI(path).slice(BASE.length);
      return [p, `${p}.html`, `${p.replace(/\/$/, "")}/index.html`, p === "" ? "index.html" : ""].find(c => c && existsSync(join(out, c)) && !c.endsWith("/"));
    };
    const links = (file: string) => [...html[file].matchAll(/\shref="([^"]+)"/g)].map(m => m[1]).filter(h => !/^(https?:|mailto:|data:)/.test(h))
      .map(h => { const [path, hash] = h.split("#"); return { href: h, hash, abs: path === "" ? `${BASE}${file}` : path.startsWith("/") ? path : `${BASE}${join(dirname(file), path)}` }; });
    const own = (abs: string) => spaceOfPath(abs).id === space.id;

    it("has its home in English, no French page, and a 404 page", () => {
      for (const p of ["index.html", "404.html"]) expect(html[p], p).toBeDefined();
      expect(html["index.html"]).toMatch(/<html lang="en"/);
      expect(Object.keys(html).filter(f => f.startsWith("fr/"))).toEqual([]);
      if (space.id === "world")
        for (const p of ["quickstart.html", "guides/quests/create-pack.html", "reference/standards/quests.html", "reference/specs/alta-game-0.3.html", "ui/components/quest-rail.html"])
          expect(html[p], p).toBeDefined();
    });

    it("every link and anchor to this space resolves to a built page", () => {
      const dead: string[] = [];
      let checked = 0;
      for (const file of Object.keys(html)) for (const l of links(file).filter(l => own(l.abs))) {
        const t = target(redirected(l.abs.replace(/\.html$/, "")));
        checked++;
        if (!t) { dead.push(`${file} -> ${l.href}`); continue; }
        if (l.hash && t.endsWith(".html") && !readFileSync(join(out, t), "utf8").includes(`id="${l.hash}"`)) dead.push(`${file} -> ${l.href} (no anchor)`);
      }
      expect(dead).toEqual([]);
      expect(checked).toBeGreaterThan(space.id === "world" ? 500 : 5);
    });

    it("every link to another space is a path of the site that leads to one of its pages and its anchor; none is a full address of the site", () => {
      const bad: string[] = [];
      let n = 0;
      for (const [file, text] of Object.entries(html)) {
        for (const l of links(file).filter(l => !own(l.abs))) { n++; const why = unresolved(redirected(l.abs) + (l.hash ? `#${l.hash}` : "")); if (why) bad.push(`${file} -> ${l.href} (${why})`); }
        for (const [, href] of text.matchAll(/<a\b[^>]*\shref="(https:\/\/(?:docs|world)\.altasystem\.ai[^"]*)"/g)) bad.push(`${file} -> ${href} (a path, not an address)`);
      }
      expect(bad).toEqual([]);
      // At least the product switcher on every page but the 404.
      expect(n).toBeGreaterThanOrEqual(Object.keys(html).filter(f => f !== "404.html").length * (SPACES.length - 1));
    });

    it("no orphan: every page is at most two clicks from the home page", () => {
      const seen = new Set(["index.html"]);
      let frontier = [...seen];
      for (let depth = 0; depth < 2; depth++) {
        const next: string[] = [];
        for (const f of frontier) for (const l of (html[f] ? links(f) : [])) { const t = target(l.abs.replace(/\.html$/, "")); if (t?.endsWith(".html") && !seen.has(t)) { seen.add(t); next.push(t); } }
        frontier = next;
      }
      expect(Object.keys(html).filter(f => !seen.has(f) && f !== "404.html")).toEqual([]);
    });

    it("the top bar has the product switcher: every space by its name, the current one marked", () => {
      for (const [file, lang] of [["index.html", "en"]] as const) {
        const nav = html[file].slice(html[file].indexOf('class="alta-spaces"'));
        expect(nav, file).toContain('aria-controls="alta-spaces-list"');
        expect(nav).toContain('aria-expanded="false"');
        for (const s of SPACES as Space[]) {
          const href = `${s.base}${lang === "fr" ? "fr/" : ""}`;
          expect(nav, `${file}: ${s.id}`).toMatch(new RegExp(`<a class="alta-spaces-link( is-current)?" href="${href}"[^>]*>[\\s\\S]*?${s.name[lang]}`));
        }
        expect([...nav.matchAll(/aria-current="true"/g)].length, file).toBe(1);
        expect(nav).toMatch(new RegExp(`class="alta-spaces-link is-current" href="${BASE}${lang === "fr" ? "fr/" : ""}" aria-current="true"`));
      }
    });

    it("the top bar names the product next to the logo, and the page carries the space's accent", () => {
      expect(html["index.html"]).toContain(`<span class="alta-space-label">${space.label}</span>`);
      if (space.accent) expect(html["index.html"]).toContain(`html:root{--alta-link:${space.accent.light};`);
      if (space.accent) expect(html["index.html"]).toContain(`html.dark:root{--alta-link:${space.accent.dark};`);
    });

    it("links to the repository point at its main branch, and no page loads anything from a third party", () => {
      for (const [file, text] of Object.entries(html)) {
        for (const [, href] of text.matchAll(/href="(https:\/\/github\.com[^"]*)"/g))
          expect(href, file).toMatch(/^https:\/\/github\.com\/altasystem-ai\/alta(\/(blob|tree|edit)\/main\/[\w./-]+|\/issues\/new\?.*)?$/);
        expect([...text.matchAll(/<(?:script|link|img)[^>]+(?:src|href)="(https?:[^"]+)"/g)].map(m => m[1]), file).toEqual([]);
      }
    });

    it("for agents: every page has its Markdown, clean of components, and llms.txt lists every public page", () => {
      const pages = Object.keys(html).filter(f => f !== "404.html");
      const llms = readFileSync(join(out, "llms.txt"), "utf8");
      for (const f of pages) {
        const md = f.replace(/\.html$/, ".md");
        expect(existsSync(join(out, md)), md).toBe(true);
        const text = readFileSync(join(out, md), "utf8");
        expect(text, md).toMatch(/^# /m);
        expect(text, md).not.toMatch(/<(Steps|Step|Prereqs|TryIt|NextSteps|ErrorRef|Callout|FieldTable|BeforeAfter|template)\b|<!-- example:/);
        if (!EN_ONLY.test(f)) expect(llms, md).toContain(`${URL_}/${md})`);
      }
      expect(llms).toMatch(new RegExp(`^# ${space.title} docs`));
      if (space.id === "world") expect(readFileSync(join(out, "llms-full.txt"), "utf8")).toContain("# Make a step that does it");
    });

    it("for agents: a link of a Markdown page to a page of the docs leads to its Markdown, with its anchor", () => {
      const bad: string[] = [];
      let twins = 0;
      for (const md of walk(out, (n: string) => n.endsWith(".md"))) {
        // The prose only: a code block may show a link as an example.
        const text = segments(readFileSync(join(out, md), "utf8")).map((s: any) => s.prose ?? "").join("\n").replace(/`[^`\n]*`/g, "");
        for (const [, href] of text.matchAll(/(?:\]\(|\shref=")([^)\s"]+)/g)) {
          // No link is left as a path or a relative link (it would be read from the Markdown's own address).
          if (!/^(#|[a-z][a-z0-9+.-]*:)/i.test(href)) { bad.push(`${md} -> ${href} (not an address)`); continue; }
          if (!href.startsWith(`${ORIGIN}/`)) continue;
          const [path, hash] = href.slice(ORIGIN.length).split("#");
          if (/\.(?!md$)[a-z0-9]+$/i.test(path)) continue;   // a file that is no page (a picture, llms.txt)
          if (!path.endsWith(".md")) { bad.push(`${md} -> ${href} (a page, not its Markdown)`); continue; }
          twins++;
          // The twin is there (built here for this space, a source page for another one), and so is its anchor.
          const page = own(path) ? path.slice(BASE.length) : "";
          if (own(path) ? !existsSync(join(out, page)) : !sourceOf(path)) { bad.push(`${md} -> ${href} (no such Markdown)`); continue; }
          if (!hash) continue;
          const why = own(path) ? (html[page.replace(/\.md$/, ".html")]?.includes(`id="${decodeURIComponent(hash)}"`) ? undefined : "no anchor") : unresolved(`${path.replace(/\.md$/, "")}#${hash}`);
          if (why) bad.push(`${md} -> ${href} (${why})`);
        }
      }
      expect(bad).toEqual([]);
      expect(twins).toBeGreaterThan(space.id === "world" ? 500 : 0);
    });

    it("for agents: every page names its Markdown twin and the space's llms.txt in its head; llms.txt lists the whole files with their size", () => {
      for (const [f, text] of Object.entries(html)) {
        expect(text.slice(0, text.indexOf("</head>")), f).toContain(`<link rel="llms-txt" type="text/plain" href="${BASE}llms.txt"`);
        const twin = [...text.matchAll(/<link rel="alternate" type="text\/markdown" href="([^"]+)">/g)].map(m => m[1]);
        // The 404 page has no twin: the address it answers is not a page.
        expect(twin, f).toEqual(f === "404.html" ? [] : [`${BASE}${f.replace(/\.html$/, ".md")}`]);
        if (f !== "404.html") expect(existsSync(join(out, twin[0].slice(BASE.length))), f).toBe(true);
      }
      const llms = readFileSync(join(out, "llms.txt"), "utf8");
      const listed = [...llms.slice(0, llms.indexOf("\n## ")).matchAll(new RegExp(`^- \\[[^\\]]+\\]\\(${URL_.replace(/[.]/g, "\\.")}/(llms-[\\w-]+\\.txt)\\): (\\d+) KB, (small|medium|large)$`, "gm"))];
      // One file per section that holds a page, then every page; a space with one section has the last one only.
      const sections = [...llms.matchAll(/^## (.+)$/gm)].map(m => m[1]).filter(n => n !== "Optional");
      const files = (llmsOf(space.id).sections as [string, RegExp, string?][]).filter(s => sections.includes(s[0])).map(sectionFile);
      expect(listed.map(m => m[1])).toEqual([...(sections.length > 1 ? files : []), "llms-full.txt"]);
      for (const [, file, , size] of listed) expect(size, file).toBe(sizeClass(readFileSync(join(out, file), "utf8").length));
      if (space.id === "world") { expect(listed.map(m => m[1])).toContain("llms-quests.txt"); expect(readFileSync(join(out, "llms-start.txt"), "utf8")).toContain(`<!-- ${URL_}/quickstart.md -->`); }
    });

    it("the 404 page lists, in its own HTML, the pages a lost reader or agent most likely wanted, and the space's llms.txt", () => {
      const block = /<div id="alta-404-static" class="alta-notfound">([\s\S]*?)<\/div>\s*<div id="app"><\/div>/.exec(html["404.html"])?.[1] ?? "";
      expect(block).toContain("Page not found");
      // The pages of the space's list (sites.mjs) that exist, in its order, each by its path on the site.
      const want = (space.lost ?? []).map(l => ({ ...l, path: linkTarget(space.id, l.link)?.path as string })).filter(l => l.path && sourceOf(l.path));
      expect(want.length).toBeGreaterThan(0);
      expect([...block.matchAll(/<li><a href="([^"]+)">([^<]+)<\/a>/g)].map(m => [m[1], m[2]])).toEqual([...want.map(l => [l.path, l.en]), [`${BASE}llms.txt`, "llms.txt"]]);
      expect(block).toContain(`<a href="${BASE}">Back to the home page</a>`);
      expect(html["404.html"]).not.toMatch(/http-equiv="refresh"/i);
    });

    it("the sitemap lists the pages under the space's address", () => {
      const map = readFileSync(join(out, "sitemap.xml"), "utf8");
      expect(map).toContain(`<loc>${URL_}/</loc>`);
      expect(map).not.toMatch(/<loc>https:\/\/world\.altasystem\.ai/);
    });
  });
});

describe("links across the spaces (docs-site/scripts/links.mjs)", () => {
  it("reads a page's anchors from its source the way VitePress writes them", () => {
    const a = anchorsOfMarkdown("# Title\n\n## 15. The install plan, and how a renderer shows it\n\n### `step.kind` {#step-kind}\n\n## Same\n\n## Same\n\n<div id=\"raw\"></div>\n\n```md\n## In code\n```\n");
    for (const id of ["title", "_15-the-install-plan-and-how-a-renderer-shows-it", "step-kind", "same", "same-1", "raw"]) expect(a.has(id), id).toBe(true);
    expect(a.has("in-code")).toBe(false);
    expect(slugify("Les types de vérification du jeu")).toBe("les-types-de-verification-du-jeu");
  });

  it("a link to another space resolves to its page and its anchor, or says what is missing", () => {
    expect(unresolved("/world/reference/errors#standard-quests")).toBeUndefined();
    expect(unresolved("/reference/errors#standard-chart")).toBeUndefined();
    expect(unresolved("/reference/errors#standard-quests")).toBe("no anchor");
    expect(unresolved("/reference/advanced/specs/alta-chart-extensions-0.2#15-the-install-plan-and-how-a-renderer-shows-it")).toBe("no anchor");
    expect(unresolved("/world/no-such-page")).toBe("no page");
  });

  it("finds every dead link and anchor of an assembled site, across its spaces", () => {
    const dir = mkdtempSync(join(tmpdir(), "docs-links-"));
    const put = (f: string, s: string) => { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), s); };
    put("index.html", `<a href="/world/a#x">ok</a><a href="/world/a#y">bad anchor</a><a href="/nope">bad page</a><a href="/old#z">moved</a><a href="https://example.com/x">out</a>`);
    put("world/a.html", `<h2 id="x">X</h2><a href="/#top">bad</a><a href="./a#x">ok</a>`);
    put("new.html", `<p id="z"></p>`);
    put("_redirects", "/old  /new  301\n");
    try {
      const { checked, dead } = deadLinks(dir);
      expect(checked).toBe(6);
      expect(dead).toEqual(["/index.html -> /world/a#y (no anchor)", "/index.html -> /nope", "/world/a.html -> /#top (no anchor)"]);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});

describe("the assembled site", () => {
  let dir: string;
  let out: string;
  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), "docs-assemble-"));
    out = join(dir, "out");
    const put = (f: string, s: string) => { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), s); };
    put("out/index.html", "global"); put("out/404.html", "global 404");
    put("out/_headers", "/*\n  X-Content-Type-Options: nosniff\n"); put("out/_redirects", "/old  /new  301\n");
    put("world/index.html", "world"); put("world/404.html", "world 404"); put("world/guides/x.html", "x");
    put("world/_redirects", "/world/fr/reference/specs/*  /world/reference/specs/:splat  302\n");
    put("company/index.html", "company");
    assemble(out, { world: join(dir, "world"), company: join(dir, "company") });
  });
  afterAll(() => dir && rmSync(dir, { recursive: true, force: true }));

  it("puts each product space under its base, and its _redirects and the cache of its assets at the root", () => {
    expect(readFileSync(join(out, "world/guides/x.html"), "utf8")).toBe("x");
    expect(readFileSync(join(out, "company/index.html"), "utf8")).toBe("company");
    expect(existsSync(join(out, "world/_redirects"))).toBe(false);
    const redirects = readFileSync(join(out, "_redirects"), "utf8");
    expect(redirects).toMatch(/^\/old {2}\/new {2}301$/m);
    expect(redirects).toMatch(/^\/world\/fr\/reference\/specs\/\* {2}\/world\/reference\/specs\/:splat {2}302$/m);
    const headers = readFileSync(join(out, "_headers"), "utf8");
    for (const s of PRODUCTS as Space[]) expect(headers).toContain(`${s.base}assets/*\n  Cache-Control: public, max-age=31536000, immutable`);
  });

  it("is served whole by the preview: clean addresses, the redirects, and the 404 page of the space an address is in", async () => {
    const server = start({ port: 0, root: out, quiet: true });
    await new Promise(r => server.once("listening", r));
    const at = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    try {
      const get = (p: string) => fetch(at + p, { redirect: "manual" });
      expect(await (await get("/world/guides/x")).text()).toBe("x");
      expect(await (await get("/company/")).text()).toBe("company");
      const missing = await get("/world/nope");
      expect([missing.status, await missing.text()]).toEqual([404, "world 404"]);
      expect((await get("/nope")).status).toBe(404);
      const moved = await get("/old");
      expect([moved.status, moved.headers.get("location")]).toEqual([301, "/new"]);
      expect((await get("/world/fr/reference/specs/a")).headers.get("location")).toBe("/world/reference/specs/a");
      expect((await get("/../../etc/passwd")).status).toBe(404);
    } finally { server.close(); }
  });

  it("is built by docs:build and served by docs:preview; only the global space keeps a deployment note; the preview workflow uploads the one folder", () => {
    const scripts = JSON.parse(read("package.json")).scripts;
    expect(scripts["docs:build"]).toMatch(/gen-all\.mjs --check && node docs-site\/scripts\/build\.mjs$/);
    expect(scripts["docs:preview"]).toBe("node docs-site/scripts/preview.mjs");
    for (const s of PRODUCTS as Space[]) expect(existsSync(join(ROOT, s.dir, "wrangler.toml")), s.dir).toBe(false);
    const toml = read("docs-site/wrangler.toml");
    expect(toml).toMatch(/PREPARED, NOT RUN/);
    for (const s of PRODUCTS as Space[]) expect(toml).toContain(s.base);
    const preview = read(".github/workflows/docs-preview.yml");
    expect([...preview.matchAll(/^\s+path: (\S+)$/gm)].map(m => m[1])).toEqual(["docs-site/.vitepress/dist"]);
    for (const s of PRODUCTS as Space[]) expect(preview).toContain(`${s.dir}/**`);
    for (const f of walk(join(ROOT, ".github/workflows"))) expect(read(`.github/workflows/${f}`), f).not.toMatch(/docs-(world|company)\/\.vitepress\/dist|alta-world-docs/);
  });
});
