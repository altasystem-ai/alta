// The tab Knowledge of a space in Alta OS's own page (alta-knowledge-0.1 §9). On the demo server: the example space's
// profile (a block confirmed, one proposed with why and the document it comes from, one declined), its documents found
// by the route's search and filtered, a document open with its text rendered as text, and a gesture refused by the
// server in its own words; the page alone (`?demo`) says it shows an example and offers no gesture. On a server of its
// own (a temporary home, the fakes, ALTA_SANDBOX=1, the example charts of examples/space installed in a space as the
// server tests install them, each with its token of Alta's MCP server): the director proposes over MCP, the owner
// writes a block and sees it confirmed, confirms the proposal, declines a change beside the confirmed text, loses a
// race and reads the server's words; adds a note, finds it by search, confirms it, removes it.
import { spawn, type ChildProcess } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { SERVERS } from "./fixtures";
import { chartAt } from "../helpers/charts";

const ROOT = process.cwd();
const FAKES = join(ROOT, "tests", "fakes");

const errorsOf = (page: Page) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(String(e)));
  page.on("console", m => { if (m.type() === "error" && !/the server responded with a status of 4\d\d/.test(m.text())) errors.push(m.text()); });
  return errors;
};
const block = (page: Page, key: string) => page.locator(`.kn-blocks > li[data-block="${key}"]`);
const rows = (page: Page) => page.locator(".kn-rows > li");

test.describe("on the demo machine", () => {
  const open = (page: Page, hash: string) => page.goto(`${SERVERS.demo.base}/?t=${SERVERS.demo.token}${hash}`);

  test("the profile: each block with its state, who proposed and why, the document it comes from, a declined proposal", async ({ page }) => {
    const errors = errorsOf(page);
    await open(page, "#spaces/bakery/knowledge");
    await expect(page.locator('a.nav-item[href="#spaces/bakery/knowledge"]')).toHaveAttribute("aria-current", "page");
    await expect(block(page, "offer").locator('[data-part="state"]')).toHaveText("Confirmed");
    await expect(block(page, "offer").locator('[data-part="confirmed"]')).toContainText("Sourdough bread and pastries");
    const audience = block(page, "audience");
    await expect(audience.locator('[data-part="state"]')).toHaveText("Proposed");
    await expect(audience.locator('[data-part="proposed"]')).toContainText("Proposed by Lead of a workspace (Ada)");
    await expect(audience.locator('[data-part="why"]')).toHaveText("Why: Said in the interview of 13 December.");
    await expect(audience.locator('[data-part="from"] a')).toHaveText("What the owner said about Sundays");
    await expect(audience.getByRole("button", { name: "Confirm" })).toBeEnabled();
    await expect(block(page, "voice").locator('[data-part="state"]')).toHaveText("Empty");
    await expect(block(page, "voice").locator('[data-part="declined"]')).toContainText("The last proposal of Lead of a workspace was declined");
    await expect(block(page, "positioning").locator('[data-part="ask"]')).toContainText("Asked: What sets the offer apart");
    // The proposal's document opens.
    await audience.locator('[data-part="from"] a').click();
    await expect(page).toHaveURL(/#spaces\/bakery\/knowledge\/d-20261213-q8m2rt$/);
    await expect(page.locator(".kn-doc-title")).toHaveText("What the owner said about Sundays");
    // In French: the standard's words.
    await open(page, "#spaces/bakery/knowledge");
    await page.locator(".lang button", { hasText: "FR" }).click();
    await expect(block(page, "audience").locator('[data-part="state"]')).toHaveText("Proposé");
    await expect(block(page, "audience").getByRole("button", { name: "Confirmer" })).toBeVisible();
    await page.locator(".lang button", { hasText: "EN" }).click();
    expect(errors).toEqual([]);
  });

  test("a file the owner added is saved under its name", async ({ page }) => {
    await page.route("**/api/spaces/bakery/documents/d-20261213-q8m2rt*", async r => {
      if (r.request().url().includes("file=1")) return r.fulfill({ contentType: "text/html", body: "<p>prices</p>" });
      const v = await (await r.fetch()).json();
      return r.fulfill({ json: { ...v, header: { ...v.header, file: "files/prices of 2026.html" } } });
    });
    await open(page, "#spaces/bakery/knowledge/d-20261213-q8m2rt");
    const saved = page.waitForEvent("download");
    await page.getByRole("button", { name: "Save the file" }).click();
    const file = await saved;
    expect(file.suggestedFilename()).toBe("prices of 2026.html");
    expect(readFileSync(await file.path(), "utf8")).toBe("<p>prices</p>");
  });

  test("the documents: the route's search by words, the filters, a document open, a gesture refused by the server", async ({ page }) => {
    const errors = errorsOf(page);
    await open(page, "#spaces/bakery/knowledge");
    await expect(rows(page)).toHaveCount(8);
    await expect(page.locator('[data-part="counts"]')).toContainText("8 documents in the workspace");
    await page.locator('.kn-search input[name="q"]').fill("article acidity");
    await page.locator(".kn-search").getByRole("button", { name: "Search" }).click();
    await expect(rows(page)).toHaveCount(2);
    await expect(rows(page).first()).toContainText("Article: why sourdough keeps longer");
    await page.locator('.kn-search input[name="q"]').fill("");
    await page.locator(".kn-search").getByRole("button", { name: "Search" }).click();
    await page.locator('.kn-search select[name="kind"]').selectOption("team-lead.weekly-report");
    await expect(rows(page)).toHaveCount(1);
    await expect(rows(page).first()).toContainText("Weekly report, week 49");
    await page.locator('.kn-search select[name="kind"]').selectOption("");
    await page.locator('.kn-search select[name="by"]').selectOption("marketing-machine");
    await expect(rows(page)).toHaveCount(5);
    await expect(rows(page).first()).toContainText("Written by Marketing (Iris)");
    await rows(page).first().locator("a").click();
    await expect(page).toHaveURL(/#spaces\/bakery\/knowledge\/d-20261214-k3p9qa$/);
    // The text, rendered as text: its Markdown heading is a heading, nothing else of it is markup.
    await expect(page.locator('.kn-doc-body h3')).toHaveText("Why sourdough keeps longer");
    await expect(page.locator('[data-part="who"]')).toContainText("Written by Marketing (Iris)");
    await page.getByRole("button", { name: "Confirm" }).click();
    await expect(page.locator('[data-part="refused"]')).toHaveText("Refused by the server: a demo keeps nothing.");
    // A block's gesture, refused the same way.
    await open(page, "#spaces/bakery/knowledge");
    await block(page, "audience").getByRole("button", { name: "Confirm" }).click();
    await expect(block(page, "audience").locator('[data-part="refused"]')).toHaveText("Refused by the server: a demo keeps nothing.");
    expect(errors).toEqual([]);
  });

  test("the page alone shows the example: it says so and offers no gesture", async ({ page }) => {
    const errors = errorsOf(page);
    await page.goto(`${SERVERS.demo.base}/?demo#spaces/bakery/knowledge`);
    await expect(page.locator('.kn [data-part="example"]').first()).toHaveText("An example workspace: nothing can be changed here.");
    await expect(block(page, "audience").getByRole("button", { name: "Confirm" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Add a note" })).toBeDisabled();
    await expect(rows(page)).toHaveCount(8);
    expect(errors).toEqual([]);
  });
});

test.describe("on a machine of its own", () => {
  test.describe.configure({ mode: "serial" });
  let server: ChildProcess | undefined;
  let home = "";
  const PORT = Number(process.env.ALTA_E2E_KNOWLEDGE_PORT ?? SERVERS.demo.port + 23);
  const BASE = `http://127.0.0.1:${PORT}`;
  const TOKEN = "e2e-knowledge-token";
  const tokens: Record<string, string> = {};
  const api = async (method: string, path: string, body?: unknown) => {
    const r = await fetch(`${BASE}${path}`, { method, headers: { "X-Alta-Token": TOKEN, "Content-Type": "application/json", ...(method !== "GET" ? { Origin: BASE } : {}) }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
    return { status: r.status, body: await r.json().catch(() => null) as any };
  };
  // Alta's MCP server, as a runtime calls it with the instance's token (tests/wave2-wiring.test.ts).
  let rid = 0;
  const mcp = async (token: string, body: unknown) => {
    const r = await fetch(`${BASE}/mcp`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
    const text = await r.text();
    return text ? JSON.parse(text) : null;
  };
  const tool = async (token: string, name: string, args: Record<string, unknown>) => {
    await mcp(token, { jsonrpc: "2.0", id: ++rid, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "0" } } });
    const r = await mcp(token, { jsonrpc: "2.0", id: ++rid, method: "tools/call", params: { name, arguments: args } });
    expect(r.result?.isError, JSON.stringify(r)).toBe(false);
    return r.result.structuredContent;
  };

  test.beforeAll(async () => {
    home = mkdtempSync(join(tmpdir(), "world-e2e-knowledge-"));
    server = spawn(process.execPath, [join(ROOT, "server/server.mjs"), "--port", String(PORT), "--allow-install"], {
      env: {
        ...process.env, ALTA_USER_HOME: home, ALTA_SANDBOX: "1", XDG_CONFIG_HOME: join(home, ".config"), ALTA_TOKEN: TOKEN,
        ALTA_EVENTS_HOME: join(home, "events"), ALTA_BIN_PATH: join(FAKES, "bin"), ALTA_OPENCLAW: join(FAKES, "openclaw", "openclaw"),
        FAKE_LOG: join(home, "calls.jsonl"), ALTA_HOST_OS: "macos", ALTA_HOST_ARCH: "arm64", ALTA_HOST_MACHINE: "cpu:8,memory:16Gi,disk:100Gi,gpu:1",
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    await new Promise<void>((ok, ko) => {
      let out = "";
      const t = setTimeout(() => ko(new Error(`the server did not start: ${out}`)), 20_000);
      const read = (c: Buffer) => { out += c; if (/Alta server on 127\.0\.0\.1:\d+/.test(out)) { clearTimeout(t); ok(); } };
      server!.stdout!.on("data", read); server!.stderr!.on("data", read);
    });
    // The space added through its route (which writes the machine's document), then the example charts of
    // examples/space in it, their release records where alta-spaces-0.1 §2 keeps them, and a token of Alta's MCP
    // server for each (as tests/wave2-wiring.test.ts installs them).
    expect((await api("POST", "/api/spaces", { id: "bakery", title: "Bakery" })).status).toBe(201);
    const { newToken, keepToken } = await import(join(ROOT, "server/alta-mcp/tokens.mjs"));
    for (const [example, at] of [["director", "2026-12-01T00:00:00Z"], ["marketing", "2026-12-01T00:01:00Z"]]) {
      const id = chartAt(join(ROOT, "examples/space", example, "chart.json")).id;
      const folder = join(home, "charts", `bakery-${id}`);
      cpSync(join(ROOT, "examples/space", example), folder, { recursive: true });
      const dir = join(home, ".local/state/alta/spaces/bakery/charts", id);
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, "release.json"), JSON.stringify({ chart: id, space: "bakery", version: "0.1.0", revision: 1, folder, installedAt: at }));
      const t = newToken();
      keepToken("bakery", id, t.hash, { home });
      tokens[id] = t.token.toString("utf8");
    }
    // The director writes what the owner said, then proposes the offer from it.
    const said = await tool(tokens.director, "knowledge_write", { kind: "owner.said", title: "The interview of Monday", body: "Sourdough bread and a brunch box on Sunday." });
    await tool(tokens.director, "knowledge_propose", { block: "offer", text: "Sourdough bread and pastries, sold in the shop.", why: "Said in the interview of Monday.", from: [said.id] });
  });
  // The server gone first: it still writes in its home as it stops.
  test.afterAll(async () => {
    if (server && server.exitCode === null) { const gone = new Promise(ok => server!.once("exit", ok)); server.kill(); await gone; }
    rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  });

  test("a block written and confirmed, a proposal confirmed, a change declined, a lost race in the server's words", async ({ page }) => {
    test.setTimeout(60_000);
    const errors = errorsOf(page);
    await page.goto(`${BASE}/?t=${TOKEN}#spaces/bakery/knowledge`);
    const offer = block(page, "offer"), voice = block(page, "voice");
    await expect(offer.locator('[data-part="state"]')).toHaveText("Proposed");
    await expect(offer.locator('[data-part="why"]')).toHaveText("Why: Said in the interview of Monday.");
    await expect(offer.locator('[data-part="from"] a')).toHaveText("The interview of Monday");
    await expect(block(page, "marketing/channels").locator(".kn-tag")).toHaveText("Marketing of a space only");

    // Written by the owner: confirmed at once.
    await expect(voice.locator('[data-part="state"]')).toHaveText("Empty");
    await voice.getByRole("button", { name: "Write" }).click();
    await voice.locator('textarea[name="text"]').fill("Warm and short. No superlatives.");
    await voice.getByRole("button", { name: "Save and confirm" }).click();
    await expect(voice.locator('[data-part="done"]')).toHaveText("How it speaks is written and confirmed.");
    await expect(voice.locator('[data-part="state"]')).toHaveText("Confirmed");
    await expect(voice.locator('[data-part="confirmed"]')).toContainText("Warm and short. No superlatives.");

    // The proposal confirmed.
    await offer.getByRole("button", { name: "Confirm" }).click();
    await expect(offer.locator('[data-part="state"]')).toHaveText("Confirmed");
    expect((await api("GET", "/api/spaces/bakery/profile")).body.blocks.offer).toMatchObject({ state: "confirmed", confirmed: { text: "Sourdough bread and pastries, sold in the shop." } });

    // A change beside the confirmed text, then declined: the confirmed text stays.
    await tool(tokens.director, "knowledge_propose", { block: "offer", text: "Sourdough bread, pastries and a brunch box on Sunday.", why: "The brunch box sells." });
    await page.reload();
    await expect(offer.locator('[data-part="state"]')).toHaveText("A change is proposed");
    await expect(offer.locator('[data-part="change"] [data-part="confirmed"]')).toContainText("Sourdough bread and pastries, sold in the shop.");
    await expect(offer.locator('[data-part="change"] [data-part="proposed"]')).toContainText("a brunch box on Sunday");
    await offer.getByRole("button", { name: "Decline" }).click();
    await expect(offer.locator('[data-part="state"]')).toHaveText("Confirmed");
    await expect(offer.locator('[data-part="declined"]')).toContainText("The last proposal of Director of a space was declined");

    // A lost race: the block changes after the page showed it; the page's gesture is refused as the server words it.
    await voice.getByRole("button", { name: "Edit" }).click();
    const now = (await api("GET", "/api/spaces/bakery/profile")).body.blocks.voice;
    expect((await api("POST", "/api/spaces/bakery/profile/voice", { do: "write", rev: now.rev, text: "Warm, short, precise." })).status).toBe(200);
    await voice.locator('textarea[name="text"]').fill("Something else.");
    await voice.getByRole("button", { name: "Save and confirm" }).click();
    await expect(voice.locator('[data-part="refused"]')).toHaveText(`Refused by the server: the block changed since it was shown (the block is at rev ${now.rev + 1}): look at it again.`);
    await expect(voice.locator('[data-part="confirmed"]')).toContainText("Warm, short, precise.");
    expect(errors).toEqual([]);
  });

  test("a note added, found by search, opened, confirmed, then removed", async ({ page }) => {
    test.setTimeout(60_000);
    const errors = errorsOf(page);
    await page.goto(`${BASE}/?t=${TOKEN}#spaces/bakery/knowledge`);
    await page.getByRole("button", { name: "Add a note" }).click();
    const panel = page.locator(".kn-panel");
    await panel.locator('input[name="title"]').fill("Prices of the shop");
    await panel.locator('textarea[name="body"]').fill("# Prices\n\n- Sourdough loaf: 6 euros\n- Croissant: 1.50 euros\n\n<script>alert(1)</script>");
    await panel.getByRole("checkbox", { name: "What is sold" }).check();
    await panel.getByRole("button", { name: "Add the note" }).click();
    await expect(page.locator('[data-part="added"]')).toContainText("The note is added.");

    await page.locator('.kn-search input[name="q"]').fill("croissant");
    await page.locator(".kn-search").getByRole("button", { name: "Search" }).click();
    await expect(rows(page)).toHaveCount(1);
    await expect(rows(page).first()).toContainText("Prices of the shop");
    await expect(rows(page).first()).toContainText("Written by the owner");
    await rows(page).first().locator("a").click();
    await expect(page.locator(".kn-doc-title")).toHaveText("Prices of the shop");
    await expect(page.locator(".kn-doc-body h3")).toHaveText("Prices");
    await expect(page.locator(".kn-doc-body li")).toHaveText(["Sourdough loaf: 6 euros", "Croissant: 1.50 euros"]);
    // The text is shown as text: the tag is words on the page, never an element.
    await expect(page.locator(".kn-doc-body")).toContainText("<script>alert(1)</script>");
    await expect(page.locator(".kn-doc-body script")).toHaveCount(0);
    await expect(page.locator('[data-part="about"]')).toHaveText("What is sold");

    await page.getByRole("button", { name: "Confirm" }).click();
    await expect(page.locator('[data-part="done"]')).toHaveText("The document is confirmed.");
    await expect(page.locator('[data-part="status"]')).toContainText("Confirmed");
    await page.getByRole("button", { name: "Remove" }).click();
    await page.getByRole("button", { name: "Remove the document" }).click();
    await expect(page).toHaveURL(/#spaces\/bakery\/knowledge$/);
    await page.locator('.kn-search input[name="q"]').fill("croissant");
    await page.locator(".kn-search").getByRole("button", { name: "Search" }).click();
    await expect(page.locator('[data-part="no-docs"]')).toHaveText("No document holds these words.");
    expect(errors).toEqual([]);
  });

  test("past 20 documents: 20 shown, then the next ones, each once, in English and in French", async ({ page, browser }) => {
    test.setTimeout(60_000);
    const errors = errorsOf(page);
    for (let i = 0; i < 26; i++) expect((await api("POST", "/api/spaces/bakery/documents", { kind: "owner.note", title: `Shelf ${String(i).padStart(2, "0")}`, body: `Shelf ${i} of the shop: rye loaves.` })).status).toBe(201);
    await page.goto(`${BASE}/?t=${TOKEN}#spaces/bakery/knowledge`);
    await page.locator('.kn-search input[name="q"]').fill("rye");
    await page.locator(".kn-search").getByRole("button", { name: "Search" }).click();
    await expect(rows(page)).toHaveCount(20);
    await expect(page.locator('[data-part="shown"]')).toHaveText("20 of 26 shown, most relevant first.");
    await page.locator('[data-part="more"]').click();
    await expect(rows(page)).toHaveCount(26);
    await expect(page.locator('[data-part="shown"]')).toHaveText("26 of 26 shown, most relevant first.");
    await expect(page.locator('[data-part="more"]')).toHaveCount(0);
    const ids = await rows(page).evaluateAll(els => els.map(e => e.getAttribute("data-doc")));
    expect(new Set(ids).size).toBe(26);
    expect(errors).toEqual([]);
    const fr = await browser.newContext({ locale: "fr-FR" });
    const pfr = await fr.newPage();
    await pfr.goto(`${BASE}/?t=${TOKEN}#spaces/bakery/knowledge`);
    await expect(pfr.locator('[data-part="shown"]')).toContainText("sur");
    await expect(pfr.locator('[data-part="more"]')).toHaveText(/^Afficher \d+ de plus$/);
    await fr.close();
  });

  test("the search by meaning turned on through its plan card, a document found by meaning, then turned off", async ({ page }) => {
    test.setTimeout(60_000);
    const errors = errorsOf(page);
    // A cloud provider's key where the memory keeps it (the fake alta-memory-key reads the same file).
    mkdirSync(join(home, ".gbrain"), { recursive: true });
    writeFileSync(join(home, ".gbrain/config.json"), JSON.stringify({ openai_api_key: "sk-fake-good-e2e-meaning-0000" }));
    expect((await api("POST", "/api/spaces/bakery/documents", { kind: "owner.note", title: "Mornings", body: "Croissant and pain au chocolat from 7." })).status).toBe(201);
    await page.goto(`${BASE}/?t=${TOKEN}#spaces/bakery/knowledge`);
    await expect(page.locator('[data-part="search-mode"]')).toHaveText("Search by words.");
    await page.locator('[data-part="meaning-toggle"]').click();
    await page.getByRole("radio", { name: /OpenAI, online/ }).check();
    await page.getByRole("button", { name: "Read the plan" }).click();
    await expect(page.locator('[data-part="meaning-notice"]')).toContainText("sent to OpenAI online");
    await page.locator('[data-part="meaning-agree"]').click();
    await expect(page.locator('[data-part="meaning-done"]')).toHaveText("The search by meaning is on. The documents are indexed in the background.");
    await expect(page.locator('[data-part="search-mode"]')).toHaveText("Search by words and by meaning, with OpenAI online.");
    // Indexed behind, a moment later: the route finds it by meaning then.
    await expect.poll(async () => (await api("GET", "/api/spaces/bakery/documents?q=pastry")).body.rows.map((r: { title: string; found?: string }) => `${r.title} ${r.found}`), { timeout: 15_000 }).toContain("Mornings meaning");
    await page.locator('.kn-search input[name="q"]').fill("pastry");
    await page.locator(".kn-search").getByRole("button", { name: "Search" }).click();
    await expect(rows(page).first()).toContainText("Mornings");
    await expect(rows(page).first().locator('[data-part="found"]')).toHaveText("Found by meaning");
    // Off: the card, the agreement, the search by words again.
    await page.locator('[data-part="meaning-toggle"]').click();
    await page.locator('[data-part="meaning-agree"]').click();
    await expect(page.locator('[data-part="search-mode"]')).toHaveText("Search by words.");
    expect(errors).toEqual([]);
  });
});
