// The quest-pack quickstart, replayed from the text of its page (docs-world/quickstart.md and fr/quickstart.md, in the
// Alta World docs; its outputs are generated into docs-site/.generated/quickstart/, DOCS-V2 §3.3):
// the commands are read from the page's Terminal blocks and run with the real `alta` in a temporary folder, the game
// is opened in Chrome and the quest is on screen, the title edit shows, the broken pack fails on `step.kind` with the
// link to the rule, and the outputs the page prints are the ones the reader gets. Then the built site at 1440 and
// 390 px: the landing's command is visible without scrolling, and no page scrolls sideways on a phone.
// No network: everything runs on 127.0.0.1. Needs Google Chrome (Playwright's `channel: "chrome"`); without it the
// browser checks are skipped and say so.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { createServer as netServer } from "node:net";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
// @ts-ignore: plain ESM scripts of the site
import { PACK, alta, breakIt, startDev } from "../docs-site/scripts/gen-quickstart.mjs";
// @ts-ignore
import { DO_IT, breakDoIt, setUp } from "../docs-site/scripts/gen-do-it.mjs";
// @ts-ignore
import { segments } from "../docs-site/scripts/lib.mjs";
// @ts-ignore
import { COMMANDS as MARKET, generate as replayMarket } from "../docs-site/scripts/gen-marketplace.mjs";
// @ts-ignore
import { COMMANDS as SERVICES, generate as replayServices } from "../docs-site/scripts/gen-services.mjs";
import { COMMANDS as BROWSER, generate as replayBrowser } from "../docs-site/scripts/gen-browser.mjs";
// @ts-ignore
import { COMMANDS as BUNDLE, generate as replayBundle } from "../docs-site/scripts/gen-bundle.mjs";
import { COMMANDS as RUNTIME_PAGES, generate as replayRuntimes } from "../docs-site/scripts/gen-runtimes.mjs";

const ROOT = join(__dirname, "..");
const SITE = join(ROOT, "docs-site");
const WORLD = join(ROOT, "docs-world");
const page = (p: string) => readFileSync(join(SITE, p), "utf8");
/** A page of the Alta World docs (the quickstart, the quest guides). */
const worldPage = (p: string) => readFileSync(join(WORLD, p), "utf8");
const generated = (f: string) => readFileSync(join(SITE, ".generated/quickstart", f), "utf8");

/** The commands of a page, in order: each line of its Terminal blocks, and the command of its "Try it". */
function commands(md: string): string[] {
  const out: string[] = [];
  for (const s of segments(md) as { prose?: string; lang?: string; body?: string }[]) {
    if (s.prose) for (const m of s.prose.matchAll(/<TryIt cmd="([^"]+)"/g)) out.push(m[1]);
    else if (/^sh \[Terminal\]$/.test(s.lang ?? "")) out.push(...s.body!.split("\n").filter(Boolean));
  }
  return out;
}
const args = (cmd: string) => { expect(cmd.startsWith("alta "), cmd).toBe(true); return cmd.slice(5).split(" "); };
const freePort = () => new Promise<number>(r => { const s = netServer().listen(0, "127.0.0.1", () => { const p = (s.address() as { port: number }).port; s.close(() => r(p)); }); });

// Chrome, if this machine has it.
type Browser = import("playwright").Browser;
let browser: Browser | null = null;
beforeAll(async () => {
  try { browser = await (await import("playwright")).chromium.launch({ channel: "chrome" }); } catch { browser = null; }
}, 60_000);
afterAll(async () => { await browser?.close(); });

describe("the quickstart's text", () => {
  for (const p of ["quickstart.md", "fr/quickstart.md"]) it(`${p}: one path, the same commands in both languages, under 600 words`, () => {
    const md = worldPage(p);
    expect(commands(md)).toEqual(["alta world new quest-pack my-first-pack", "alta lint my-first-pack", "alta world dev my-first-pack", "alta lint my-first-pack"]);
    const prose = segments(md.replace(/^---[\s\S]*?---/, "")).map((s: { prose?: string }) => s.prose ?? "").join(" ").replace(/<[^>]+>/g, " ");
    expect(prose.split(/\s+/).filter((w: string) => /\w/.test(w)).length).toBeLessThanOrEqual(600);
    expect(md).toContain('"My First Pack: hello"');
    expect(md).toContain('<ErrorRef id="step.kind" />');
  });
});

describe("the quickstart, replayed", () => {
  let dir: string;
  beforeAll(() => { dir = mkdtempSync(join(tmpdir(), "alta-quickstart-test-")); });
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it("creates the pack, checks it, shows it in the game, shows the edit, and teaches the error", async (ctx) => {
    const [create, check, dev, recheck] = commands(worldPage("quickstart.md"));

    // 1. Create: the output and the file are the ones the page prints.
    const created = alta(args(create), dir);
    expect(created.code).toBe(0);
    expect(created.out).toBe(generated("new.txt"));
    const file = join(dir, PACK, "quests.json");
    expect(readFileSync(file, "utf8")).toBe(generated("quests.json"));

    // 3. Check: ok.
    const checked = alta(args(check), dir);
    expect(checked.code).toBe(0);
    expect(checked.out).toBe(generated("check.txt"));

    // 4 and 5. See it in the game, then the changed title.
    if (browser) {
      const look = async (text: string) => {
        const run = await startDev(args(dev).at(-1)!, dir, await freePort());
        try {
          expect(run.url).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/\?t=/);
          const tab = await browser!.newPage({ viewport: { width: 1280, height: 800 } });
          await tab.goto(`${run.url}&nointro`);
          await tab.getByText(text).first().waitFor({ state: "visible", timeout: 30_000 });
          await tab.close();
        } finally { await run.stop(); }
      };
      await look("My First Pack: first steps");
      writeFileSync(file, readFileSync(file, "utf8").replace('"en": "My First Pack: first steps"', '"en": "My First Pack: hello"'));
      await look("My First Pack: hello");
    } else ctx.annotate?.("Chrome not found: the game was not opened");

    // 6. Break it on purpose: the check fails on step.kind, says how to fix it and links to the rule's anchor.
    const good = readFileSync(file, "utf8");
    writeFileSync(file, breakIt(good));
    const broken = alta(args(recheck), dir);
    expect(broken.code).toBe(1);
    expect(broken.out).toContain("[step.kind]");
    expect(broken.out).toContain('fix: Write "kind" with one of:');
    expect(broken.out).toContain("https://docs.altasystem.ai/reference/errors#step-kind");
    expect(page("reference/errors.md")).toContain("{#step-kind}");
    expect(broken.out).toBe(generated("check-broken.txt"));
    writeFileSync(file, good);
    expect(alta(args(recheck), dir).code).toBe(0);
  }, 300_000);
});

describe("the guide \"Make a step that does it\", replayed", () => {
  const doIt = (f: string) => readFileSync(join(SITE, ".generated/do-it", f), "utf8");
  let dir: string;
  beforeAll(() => { dir = mkdtempSync(join(tmpdir(), "alta-do-it-test-")); });
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  for (const p of ["guides/quests/do-it-step.md", "fr/guides/quests/do-it-step.md"]) it(`${p}: the same commands, drawn from the example`, () => {
    const md = worldPage(p);
    expect(commands(md)).toEqual(["alta lint my-pack", "alta lint my-pack", "alta world dev my-pack"]);
    expect(md).toContain(`<!-- example: ${DO_IT.example} -->`);
    expect(md).toContain('<ErrorRef id="step.input-secret" />');
    expect(md).toContain('"saves": "answers.do-it.token"');
  });

  it("the example passes alta check, the secret with a saves is refused as the page shows, and the quest is in the game", async (ctx) => {
    const [check, recheck, dev] = commands(worldPage("guides/quests/do-it-step.md"));
    const file = setUp(dir);
    const checked = alta(args(check), dir);
    expect(checked.code).toBe(0);
    expect(checked.out).toBe(doIt("check.txt"));

    if (browser) {
      const run = await startDev(args(dev).at(-1)!, dir, await freePort());
      try {
        const tab = await browser.newPage({ viewport: { width: 1280, height: 800 } });
        await tab.goto(`${run.url}&nointro`);
        // The tracker shows four quests: the pack's quest is in the journal.
        await tab.locator('#actionbar .slot[data-slot="quests"]').click({ timeout: 30_000 });
        await tab.locator("#window").getByText("Talk from your phone").first().waitFor({ state: "visible", timeout: 30_000 });
        await tab.close();
      } finally { await run.stop(); }
    } else ctx.annotate?.("Chrome not found: the game was not opened");

    const good = readFileSync(file, "utf8");
    writeFileSync(file, breakDoIt(good));
    const broken = alta(args(recheck), dir);
    expect(broken.code).toBe(1);
    expect(broken.out).toContain("[step.input-secret]");
    expect(broken.out).toContain("hint:");
    expect(broken.out).toContain("https://docs.altasystem.ai/reference/errors#step-input-secret");
    expect(broken.out).toBe(doIt("check-broken.txt"));
  }, 300_000);
});

describe("the marketplace and locality guides, replayed", () => {
  // Each page's commands are the ones its generator runs, in order, in both languages; the generator runs them with the
  // real alta (a repository served on 127.0.0.1, a temporary home, a sandboxed server, a scratch repository with a
  // pushed commit), and every output the pages print is the one a reader gets.
  for (const [name, list] of Object.entries(MARKET as Record<string, string[]>)) for (const p of [`marketplace/${name}.md`, `fr/marketplace/${name}.md`])
    it(`${p}: the commands of the page are the ones replayed`, () => expect(commands(page(p))).toEqual(list));
  for (const p of ["charts/guides/declare-services.md", "fr/charts/guides/declare-services.md"])
    it(`${p}: the commands of the page are the ones replayed`, () => expect(commands(page(p))).toEqual(SERVICES));
  for (const p of ["charts/guides/browser-signin.md", "fr/charts/guides/browser-signin.md"])
    it(`${p}: the commands of the page are the ones replayed`, () => expect(commands(page(p))).toEqual(BROWSER));
  for (const p of ["charts/guides/bundle.md", "fr/charts/guides/bundle.md"])
    it(`${p}: the commands of the page are the ones replayed`, () => expect(commands(page(p))).toEqual(BUNDLE));

  it("every output the marketplace pages print is what the commands print", async () => {
    for (const [f, want] of Object.entries(await replayMarket() as Record<string, string>)) expect(want, f).toBe(readFileSync(join(SITE, f), "utf8"));
  }, 300_000);
  it("every output of the guide on online services is what the commands print", () => {
    for (const [f, want] of Object.entries(replayServices() as Record<string, string>)) expect(want, f).toBe(readFileSync(join(SITE, f), "utf8"));
  }, 120_000);
  it("every output of the guide on signing an agent in to a site is what the commands print", () => {
    for (const [f, want] of Object.entries(replayBrowser() as Record<string, string>)) expect(want, f).toBe(readFileSync(join(SITE, f), "utf8"));
  }, 120_000);
  it("every output of the guide on bundles is what the commands print", async () => {
    for (const [f, want] of Object.entries(await replayBundle() as Record<string, string>)) expect(want, f).toBe(readFileSync(join(SITE, f), "utf8"));
  }, 120_000);
});

describe("the runtimes pages, replayed", () => {
  // The concept page and the adapter guide print the commands gen-runtimes.mjs runs, in order, in both languages, and
  // every output they show is what the real alta prints (a temporary folder and home, no adapter code run).
  const pages: Record<string, string> = { concept: "runtimes/index.md", guide: "runtimes/write-an-adapter.md" };
  for (const [name, list] of Object.entries(RUNTIME_PAGES as Record<string, string[]>)) for (const p of [pages[name], `fr/${pages[name]}`])
    it(`${p}: the commands of the page are the ones replayed`, () => expect(commands(page(p))).toEqual(list));
  it("every output of the runtimes pages is what the commands print", () => {
    for (const [f, want] of Object.entries(replayRuntimes() as Record<string, string>)) expect(want, f).toBe(readFileSync(join(SITE, f), "utf8"));
  }, 120_000);
});

describe("the built site in a browser", () => {
  let out: string;
  let server: Server;
  let base: string;
  beforeAll(async () => {
    out = mkdtempSync(join(tmpdir(), "docs-site-shots-"));
    execFileSync(process.execPath, [join(ROOT, "node_modules/vitepress/bin/vitepress.js"), "build", "docs-site", "--outDir", out], { cwd: ROOT, stdio: "pipe" });
    const TYPES: Record<string, string> = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json", ".woff2": "font/woff2" };
    server = createServer((req, res) => {
      const p = decodeURI((req.url ?? "/").split("?")[0]);
      const f = [p, `${p}.html`, join(p, "index.html")].map(c => join(out, c)).find(c => existsSync(c) && statSync(c).isFile());
      if (!f) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { "content-type": TYPES[extname(f)] ?? "application/octet-stream" });
      res.end(readFileSync(f));
    });
    await new Promise<void>(r => server.listen(0, "127.0.0.1", () => r()));
    base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  }, 120_000);
  afterAll(() => { server?.close(); if (out) rmSync(out, { recursive: true, force: true }); });

  for (const [w, h] of [[1440, 900], [390, 844]]) it(`at ${w} px: the landing's command is visible without scrolling, no page scrolls sideways`, async (ctx) => {
    if (!browser) return ctx.skip();
    const tab = await browser.newPage({ viewport: { width: w, height: h } });
    for (const p of ["/"]) {
      await tab.goto(base + p);
      const box = await tab.locator(".alta-hero-cmd").boundingBox();
      expect(box, p).not.toBeNull();
      expect(box!.y + box!.height, p).toBeLessThanOrEqual(h);
    }
    for (const p of ["/", "/start/quickstart", "/start/install", "/reference/errors", "/reference/", "/marketplace/", "/marketplace/find-and-install", "/marketplace/publish", "/charts/concepts/locality", "/ui/components/", "/contribute/"]) {
      await tab.goto(base + p);
      expect(await tab.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), p).toBeLessThanOrEqual(0);
    }
    await tab.close();
  }, 120_000);
});
