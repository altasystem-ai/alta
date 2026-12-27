// The page Memory of Alta OS (alta-memory-0.2, RFC 0084), on the demo server: the graph of the example space, a page
// opened from the search and its path, the timeline, the list and a kind put aside, the questions, the sources; a
// space without a memory; then the owner's voice, recorded from a fake microphone, the machine's answers given by the
// test (the demo server runs nothing). In English and in French.
import { expect, test, type Page } from "@playwright/test";
import { SERVERS, speak } from "./fixtures";

test.use({
  launchOptions: { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] },
  permissions: ["microphone"],
});

const errorsOf = (page: Page) => { const errors: string[] = []; page.on("pageerror", e => errors.push(String(e))); return errors; };
const at = async (page: Page, hash: string) => {
  await page.goto(`${SERVERS.demo.base}/?t=${SERVERS.demo.token}#spaces/bakery`);
  await expect(page.locator('[data-part="nav-projects"] a[data-project]')).toHaveCount(2);
  await page.evaluate(h => { location.hash = h; }, hash);
};

test("the menu opens the graph; a page is found, opened and followed; then the timeline and the list", async ({ page }) => {
  const errors = errorsOf(page);
  await at(page, "home");
  await page.locator('nav a[href="#memory"]').click();
  const memory = page.locator("#memory");
  await expect(memory).toHaveAttribute("data-state", "ready");
  await expect(memory.locator("h1")).toHaveText("Memory");
  await expect(memory.locator("canvas").first()).toBeVisible();

  // The names can be hidden, and stay so when the page is opened again.
  const named = memory.locator(".memory-label:not([hidden])"), names = memory.locator('[data-part="names"]');
  await expect.poll(() => named.count()).toBeGreaterThan(5);
  await names.click();
  await expect.poll(() => named.count()).toBeLessThan(2);
  await page.evaluate(() => { location.hash = "home"; });
  await page.locator('nav a[href="#memory"]').click();
  await expect(names).toHaveAttribute("aria-pressed", "false");
  await names.click();
  await expect.poll(() => named.count()).toBeGreaterThan(5);

  await memory.locator('input[type="search"]').fill("sourdough");
  await memory.locator('input[type="search"]').press("Enter");
  await expect(page).toHaveURL(/#memory\/graph\/sourdough$/);
  const fiche = memory.locator(".memory-fiche");
  await expect(fiche).toContainText("Natural sourdough");
  // The source of a moment opens at the words it quotes, then the page is back.
  await fiche.locator('[data-part="source"]').first().click();
  await expect(fiche.locator('[data-part="said"] mark')).toHaveText("I want a bread that keeps five days.");
  await expect(fiche.locator('[data-part="said"]')).toContainText("its acidity slows the staling");
  await fiche.getByRole("button", { name: "Back to the page" }).click();
  await expect(fiche.locator('[data-part="said"]')).toHaveCount(0);
  // What it is linked to opens in its turn.
  const linked = fiche.locator('a[href^="#memory/graph/"]').first(), href = await linked.getAttribute("href");
  await linked.click();
  expect(await page.evaluate(() => location.hash)).toBe(href);

  await memory.locator('.part-tabs a[href="#memory/timeline"]').click();
  await expect(memory).toHaveAttribute("data-view", "timeline");
  await memory.locator('input[type="search"]').fill("zzz");
  await expect(memory.locator(".memory-main")).toHaveText("No page found for “zzz”.");
  await memory.locator('input[type="search"]').fill("");
  await memory.locator('.part-tabs a[href="#memory/pages"]').click();
  const rows = memory.locator('.memory-main a[href^="#memory/pages/"]');
  await expect(rows).toHaveCount(42);
  await memory.locator('.memory-chips button[data-kind="person"]').click();
  await expect.poll(() => rows.count()).toBeLessThan(42);
  // A person: the other names, and what is known with who said it, the owner's own words first.
  await page.evaluate(() => { location.hash = "#memory/pages/nora"; });
  await expect(fiche.locator('[data-part="names"]')).toContainText("Nono");
  const known = fiche.locator('[data-part="known"] li');
  await expect(known).toHaveCount(2);
  await expect(known.first()).toHaveAttribute("data-by", "owner");
  await expect(known.first()).toContainText("Added or confirmed by hand");
  await expect(known.nth(1)).toContainText("Understood by an AI");
  // What a later sentence ended is not among what is known: it is told apart, as what was said before.
  const past = fiche.locator('[data-part="past"] li');
  await expect(past).toHaveCount(1);
  await expect(past.first()).toContainText("No longer current since 2026-10-05");
  await expect(past.first()).toContainText("Ended by a later sentence");
  expect(errors).toEqual([]);
});

test("a sentence added to a page: the chart's flow is started with the page and the sentence, and the page shows it, added by hand", async ({ page }) => {
  const errors = errorsOf(page), started: any[] = [];
  // The demo server starts nothing: the test gives the answers of a machine whose chart names a flow for it.
  await page.route("**/api/flows", async r => { const res = await r.fetch(), body = await res.json(); await r.fulfill({ json: { ...body, demo: false, can: { ...body.can, write: true }, flows: [...body.flows, { ...body.flows[0], id: "note-page", key: "bakery--note-page", runs: { running: 0, asking: 0 } }] } }); });
  await page.route("**/api/memory?*", async r => { const res = await r.fetch(), body = await res.json(); await r.fulfill({ json: { ...body, flows: { ...body.flows, note: "note-page" } } }); });
  await page.route("**/api/flows/bakery--note-page/runs", async r => { started.push(r.request().postDataJSON()); await r.fulfill({ status: 201, json: { run: { id: "run-1", flow: { id: "note-page", version: "0.1.0" }, state: "running", startedAt: "2026-12-26T09:00:00Z", progress: { done: 0, total: 1 }, asking: 0 } } }); });
  await page.route("**/api/flows/runs/run-1", r => r.fulfill({ json: { summary: { id: "run-1", flow: { id: "note-page", version: "0.1.0" }, state: "done", startedAt: "2026-12-26T09:00:00Z", progress: { done: 1, total: 1 }, asking: 0 } } }));
  await page.route("**/api/memory/page?*", async r => { const res = await r.fetch(), body = await res.json(); await r.fulfill({ json: { page: { ...body.page, facts: [...started.map(s => ({ said: s.inputs.said, by: "owner" })), ...(body.page.facts ?? [])] } } }); });
  await at(page, "#memory/pages/odile");
  const fiche = page.locator(".memory-fiche"), add = fiche.locator('[data-part="add"]');
  await expect(add.locator("button")).toBeDisabled();
  await add.locator("input").fill("  Odile is the baker's aunt ");
  await add.locator("button").click();
  await expect(fiche.locator('[data-part="known"] li')).toHaveCount(1);
  await expect(fiche.locator('[data-part="known"] li')).toContainText("Odile is the baker's aunt");
  await expect(fiche.locator('[data-part="known"] li')).toContainText("Added or confirmed by hand");
  expect(started).toEqual([{ inputs: { page: "odile", said: "Odile is the baker's aunt" } }]);
  await expect(add.locator("input")).toHaveValue("");
  expect(errors).toEqual([]);
});

test("what waits on a page: kept, dropped or corrected, the chart's flow started with the line and what was decided", async ({ page }) => {
  const errors = errorsOf(page), started: any[] = [];
  await page.route("**/api/flows", async r => { const res = await r.fetch(), body = await res.json(); await r.fulfill({ json: { ...body, demo: false, can: { ...body.can, write: true }, flows: [...body.flows, { ...body.flows[0], id: "settle-fact", key: "bakery--settle-fact", runs: { running: 0, asking: 0 } }] } }); });
  await page.route("**/api/memory?*", async r => { const res = await r.fetch(), body = await res.json(); await r.fulfill({ json: { ...body, flows: { ...body.flows, settle: "settle-fact" } } }); });
  const run = (state: string) => ({ id: "run-2", flow: { id: "settle-fact", version: "0.1.0" }, state, startedAt: "2026-12-26T09:00:00Z", progress: { done: 0, total: 2 }, asking: 0 });
  await page.route("**/api/flows/bakery--settle-fact/runs", async r => { started.push(r.request().postDataJSON().inputs); await r.fulfill({ status: 201, json: { run: run("running") } }); });
  // The third decision is refused by the machine: the line stays, and the page says why.
  await page.route("**/api/flows/runs/run-2", r => r.fulfill({ json: { summary: started.length !== 3 ? run("done") : { ...run("failed"), error: "Nothing is changed: no claim of the memory holds row 1 of elio." } } }));
  // The page as the machine would give it after each decision: a line kept is the owner's, a line corrected has a new number.
  await page.route("**/api/memory/page?*", async r => {
    const res = await r.fetch(), body = await res.json();
    const facts = (body.page.facts as any[]).flatMap(f => {
      const d = started.find(s => s.row === String(f.row));
      if (!d || started.indexOf(d) > 1) return [f];
      return d.decision === "keep" ? [{ said: f.said, by: "owner", since: f.since, row: 8 }] : d.decision === "correct" ? [{ said: d.said, by: "owner", row: 9 }] : [];
    });
    // The fourth decision leaves out the line the owner kept: it is said false, under a new number.
    const told = started[3] ? facts.map(f => (f.row === 8 ? { said: `The owner said this is false: ${f.said}`, by: "owner", row: 10, denied: true } : f)) : facts;
    await r.fulfill({ json: { page: { ...body.page, facts: told } } });
  });
  await at(page, "#memory/pages/elio");
  const fiche = page.locator(".memory-fiche"), open = fiche.locator('[data-part="open"] li'), known = fiche.locator('[data-part="known"] li');
  await expect(open).toHaveCount(2);
  await expect(known).toHaveCount(1);
  await expect(known.first()).toContainText("Read in the sources");
  await open.first().getByRole("button", { name: "Keep" }).click();
  await expect(open).toHaveCount(1);
  // A line the owner kept is the owner's: it is not kept again, and it can still be left out or corrected.
  await expect(known.filter({ hasText: "Elio wants to run the second shop" })).toContainText("Added or confirmed by hand");
  await expect(fiche.locator('li[data-row="8"] button')).toHaveText(["Drop", "Correct"]);
  await expect(fiche.locator('li[data-row="1"]').getByRole("button", { name: "Keep" })).toHaveCount(0);
  await open.first().getByRole("button", { name: "Correct" }).click();
  // What is corrected is the claim: the words that say who speaks are not in the field.
  await expect(open.first().locator('[data-part="fix"] input')).toHaveValue("Elio is leaving in the spring");
  await open.first().locator('[data-part="fix"] input').fill("Elio is leaving in the summer");
  await open.first().getByRole("button", { name: "Save" }).click();
  await expect(open).toHaveCount(0);
  await expect(known).toHaveCount(3);
  await expect(fiche.locator('[data-part="known"]')).toContainText("Elio is leaving in the summer");
  await fiche.locator('li[data-row="1"]').getByRole("button", { name: "Drop" }).click();
  await expect(fiche.locator('li[data-row="1"] [role="alert"]')).toContainText("Nothing was changed. Nothing is changed: no claim of the memory holds row 1 of elio.");
  // Left out, a line is said false: that one is corrected only, and what is corrected is its claim.
  await fiche.locator('li[data-row="8"]').getByRole("button", { name: "Drop" }).click();
  const denied = fiche.locator('li[data-row="10"]');
  await expect(denied).toContainText("The owner said this is false: Elio wants to run the second shop");
  await expect(denied).toContainText("Said false by hand");
  await expect(denied.locator("button")).toHaveText(["Correct"]);
  await denied.getByRole("button", { name: "Correct" }).click();
  await expect(denied.locator('[data-part="fix"] input')).toHaveValue("Elio wants to run the second shop");
  expect(started).toEqual([{ page: "elio", row: "2", decision: "keep" }, { page: "elio", row: "3", decision: "correct", said: "Elio is leaving in the summer" }, { page: "elio", row: "1", decision: "drop" }, { page: "elio", row: "8", decision: "drop" }]);
  expect(errors).toEqual([]);
});

test("an import that stopped is said over the graph, with why, until it is hidden; the questions say what became of the last answers", async ({ page }) => {
  const errors = errorsOf(page);
  const last = (id: string, o: object) => ({ id: `run-${id}`, flow: { id, version: "0.1.0" }, state: "done", startedAt: "2026-12-26T09:00:00Z", endedAt: "2026-12-26T09:01:00Z", progress: { done: 1, total: 5 }, asking: 0, ...o });
  let asked: object = { state: "failed", failedStep: "brain", error: "The brain does not answer." }, counts = { running: 0, asking: 0, failed: 1 };
  await page.route("**/api/flows", async r => {
    const res = await r.fetch(), body = await res.json(), of = (id: string, l: object, runs: object) => ({ ...body.flows[0], id, key: `bakery--${id}`, title: { en: id, fr: id }, runs, last: last(id, l) });
    await r.fulfill({ json: { ...body, demo: false, can: { ...body.can, write: true }, flows: [...body.flows, of("import-x", { state: "failed", failedStep: "archive", error: { en: "The folder cannot be read.", fr: "Le dossier ne peut pas être lu." } }, { running: 0, asking: 0, failed: 1 }), of("ask-x", asked, counts)] } });
  });
  await page.route("**/api/memory?*", async r => { const res = await r.fetch(), body = await res.json(); await r.fulfill({ json: { ...body, questions: [{ statement: "Two names are one person." }], flows: { ...body.flows, import: "import-x", ask: ["ask-x"] } } }); });
  await at(page, "memory");
  const memory = page.locator("#memory"), line = memory.locator('.memory-head [data-part="run"]');
  await expect(line).toContainText("The last import stopped. The folder cannot be read.");
  await expect(line.getByRole("link", { name: "Open" })).toHaveAttribute("href", /run-import-x/);
  // The legend starts under it.
  await expect.poll(async () => { const l = (await line.boundingBox())!; return (await memory.locator(".memory-legend").boundingBox())!.y - l.y - l.height; }).toBeGreaterThan(0);
  await line.getByRole("button", { name: "Hide" }).click();
  await expect(line).toHaveCount(0);
  await memory.locator('.part-tabs a[href="#memory/sources"]').click();
  await expect(memory.locator('[data-part="sources"] [data-part="run"]')).toContainText("The folder cannot be read.");
  await memory.locator('.part-tabs a[href="#memory/questions"]').click();
  await expect(memory.locator('[data-part="ask-failed"]')).toContainText("The last answers were not all written. The brain does not answer.");
  await expect(memory.locator(".memory-starts").getByRole("button", { name: "Answer" })).toBeVisible();
  // Answers the engine has not taken: said, and the flow is not started a second time.
  asked = { state: "asking", held: 1 }; counts = { running: 0, asking: 1, failed: 0 };
  await page.reload();
  await page.evaluate(() => { location.hash = "memory/questions"; });
  await expect(memory.locator(".memory-starts")).toContainText("Answers kept, taken as soon as the engine runs again");
  await expect(memory.locator(".memory-starts").getByRole("button", { name: "Answer" })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("the smallest window: the legend starts under the header; a quarter opened comes into the window", async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 700 });
  await at(page, "memory");
  const memory = page.locator("#memory"), box = async (s: string) => (await memory.locator(s).boundingBox())!;
  await expect(memory.locator(".memory-legend")).toBeVisible();
  await expect.poll(async () => { const s = await box(".memory-search input"); return (await box(".memory-legend")).y - s.y - s.height; }).toBeGreaterThan(0);
  await memory.locator('.part-tabs a[href="#memory/timeline"]').click();
  await expect(memory.locator(".memory-time thead abbr").first()).toContainText(/Q[1-4]/);
  await memory.locator(".memory-time td button").first().click();
  await expect(memory.locator('[data-part="quarter"] li').first()).toBeInViewport();
});

test("two questions that count the same are told apart: what each asks, and since when", async ({ page }) => {
  await page.route(/\/api\/decisions(\?|$)/, async r => {
    const res = await r.fetch(), body = await res.json();
    const ask = (run: string, since: string) => ({ id: `step:${run}:ask`, kind: "step", space: "bakery", chart: "memory-wiki", title: { en: "Keep the statements that are true", fr: "Garder les affirmations vraies" }, ask: "pick", count: 1, since, reminded: 0, ref: { run, flow: "answer-questions", key: "ask" } });
    await r.fulfill({ json: { ...body, open: [ask("wk51-bakery-se1", "2026-12-24T09:00:00Z"), ask("wk51-bakery-se2", "2026-12-26T18:30:00Z")], waiting: { total: 2, spaces: { bakery: 2 } } } });
  });
  await at(page, "memory/questions");
  const rows = page.locator('#memory .memory-asks a');
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText("1 statement to confirm");
  await expect(rows.first()).toContainText(/Keep the statements that are true · 24 Dec 2026, \d\d:\d\d/);
  await expect(rows.nth(1)).toContainText("26 Dec 2026");
  await page.unrouteAll({ behavior: "ignoreErrors" });
});

test("the questions and the sources, in French; a space without a memory says how to begin", async ({ page }) => {
  await at(page, "memory/questions");
  await speak(page, "fr");
  const memory = page.locator("#memory");
  await expect(memory.locator("h1")).toHaveText("Mémoire");
  await expect(memory.locator('a[aria-current="page"] b')).toHaveText("2");
  await memory.locator('.part-tabs a[href="#memory/sources"]').click();
  await expect(memory.locator(".memory-main")).toContainText("488");
  // A first import that goes on, one of its steps to be tried again: why is said, and the reading is not offered a second time.
  let running = 1;
  await page.route("**/api/flows", async r => {
    const res = await r.fetch(), body = await res.json();
    const last = { id: "run-i", flow: { id: "import-x", version: "0.1.0" }, state: running ? "running" : "done", startedAt: "2026-12-26T09:00:00Z", progress: { done: 11, total: 13 }, asking: 0, ...(running ? { again: "The brain does not answer." } : {}) };
    await r.fulfill({ json: { ...body, demo: false, can: { ...body.can, write: true }, flows: [{ ...body.flows[0], id: "import-x", key: "bakery--import-x", runs: { running, asking: 0, failed: 0 }, last }] } });
  });
  await page.route("**/api/memory?*", r => r.fulfill({ json: { state: "empty", chart: "memory-wiki", title: "Memory wiki", flows: { import: "import-x" }, at: "2026-12-26T09:00:00Z", counts: { sources: 8, read: 0, kinds: [] }, pages: [], links: [], followed: [], questions: [] } }));
  await page.reload();
  await page.evaluate(() => { location.hash = "memory"; });
  const empty = memory.locator('[data-part="empty"]');
  await expect(empty.locator('[data-part="run"]')).toContainText("Import en cours : 11 étapes sur 13. Une étape n'a pas pu finir et sera réessayée : The brain does not answer.");
  await expect(empty.getByRole("button", { name: "Lancer la lecture" })).toHaveCount(0);
  running = 0;
  await expect(empty.getByRole("button", { name: "Lancer la lecture" })).toBeVisible({ timeout: 10_000 });
  await page.unroute("**/api/memory?*");
  await page.route("**/api/memory?*", r => r.fulfill({ json: { state: "none", offers: [{ chart: "memory-wiki", title: "Memory wiki" }] } }));
  await page.reload();
  await page.evaluate(() => { location.hash = "memory"; });
  await expect(memory.locator('[data-part="empty"] a[href*="memory-wiki"]')).toBeVisible();
  await page.unrouteAll({ behavior: "ignoreErrors" });
});

test("without the module that knows the voice, the page leads to adding it", async ({ page }) => {
  await page.route("**/api/runs", async r => { const res = await r.fetch(), body = await res.json(); await r.fulfill({ json: { ...body, executors: [...(body.executors ?? []), { id: "owner-voice.learn", on: true }] } }); });
  await page.route("**/api/system", async r => { const res = await r.fetch(); await r.fulfill({ response: res, json: { ...(await res.json()), ownerVoice: { state: "absent", takes: 0, seconds: 0, recordings: 0 } } }); });
  await at(page, "memory/voice");
  await page.locator('[data-part="voice"] a.memory-button').click();
  await expect(page).toHaveURL(/#charts\/owner-voice\/add$/);
  await expect(page.locator("main").last()).toContainText("Voice recognition");
});

test("the owner's voice: a refused reading says why, a good one counts, and the sound sent is a WAV", async ({ page }) => {
  const errors = errorsOf(page), sent: string[] = [];
  let reading = 0;
  const run = (n: number) => ({ id: `r${n}`, executor: "owner-voice.learn", state: "ok", log: [], result: n === 1 ? { pass: false, seconds: 1, why: "short" } : { pass: true, seconds: 12 } });
  await page.route("**/api/runs", async r => { const res = await r.fetch(), body = await res.json(); await r.fulfill({ json: { ...body, executors: [...(body.executors ?? []), { id: "owner-voice.learn", on: true }] } }); });
  await page.route("**/api/system", async r => { const res = await r.fetch(); await r.fulfill({ response: res, json: { ...(await res.json()), ownerVoice: sent.length > 1 ? { state: "learning", takes: 1, seconds: 12, recordings: 0, at: "2026-12-26T09:00:00Z" } : { state: "none", takes: 0, seconds: 0, recordings: 0 } } }); });
  await page.route("**/api/runs/plan", r => r.fulfill({ json: { planId: `p${++reading}`, card: { title: "Voice", read: { en: `Words to read, number ${reading}.`, fr: `Texte à lire, numéro ${reading}.` }, capture: { kind: "audio", required: true, maxSeconds: 30 } } } }));
  await page.route("**/api/capture/*", r => { sent.push(Buffer.from(r.request().postDataJSON().audio, "base64").subarray(0, 4).toString()); return r.fulfill({ json: { recorded: { seconds: 2 } } }); });
  await page.route("**/api/runs/run", r => r.fulfill({ json: run(Number(r.request().postDataJSON().planId.slice(1))) }));
  await at(page, "memory/voice");
  const voice = page.locator('[data-part="voice"]');
  const read = async (n: number) => {
    await expect(voice.locator("blockquote")).toHaveText(`Words to read, number ${n}.`);
    await voice.locator('[data-part="record"]').click();
    await expect(voice).toHaveAttribute("data-step", "recording");
    await page.waitForTimeout(1200);
    if (n === 1) await page.screenshot({ path: "test-results/memory-voice.png" });
    await voice.locator('[data-part="record"]').click();
  };
  await read(1);
  await expect(voice.locator('[role="status"]')).toHaveAttribute("data-good", "false");
  await expect(voice.locator("li[data-done]")).toHaveCount(0);
  await read(2);
  await expect(voice.locator('[role="status"]')).toHaveAttribute("data-good", "true");
  await expect(voice.locator("li[data-done]")).toHaveCount(1);
  expect(sent).toEqual(["RIFF", "RIFF"]);
  // Erased, it is said at once, though the machine's document still has the voice; the readings start again.
  await page.unroute("**/api/runs/run");
  await page.route("**/api/runs/run", r => r.fulfill({ json: { id: "f1", executor: "owner-voice.forget", state: "ok", log: [], result: {} } }));
  await voice.getByRole("button", { name: "Erase the voice" }).click();
  await voice.getByRole("button", { name: "Erase for good" }).click();
  await expect(voice.locator('[role="status"]')).toHaveText("Voice erased");
  await expect(voice).toContainText("No voice recorded.");
  await expect(voice.locator("li[data-done]")).toHaveCount(0);
  await expect(voice.getByRole("button", { name: "Erase the voice" })).toHaveCount(0);
  expect(errors).toEqual([]);
});
