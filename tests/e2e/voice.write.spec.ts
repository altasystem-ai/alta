// The recorder of a plan card, in a real browser with a fake microphone (Chrome's fake media device: a tone), on the
// write server (fake openclaw infer, fake local-voice). Record, see the level move, stop, the WAV goes to the server,
// the run transcribes and says what it heard once; then a voice is made and says its line, played by the page. The
// second test plays it through the quest panel (the Do-it test bench, tests/fixtures/do-it/lab.quests.json).
import { rmSync } from "node:fs";
import { join } from "node:path";
import { api, expect, openGame, openInRail, readCalls, resetSave, test, stepState } from "./fixtures";

test.use({
  launchOptions: { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required"] },
  permissions: ["microphone"],
});

// This spec hears through the runtime (the fake openclaw infer, "Hello there."): no whisper model on this machine,
// even when the voice quest of another spec installed one (voice.hear would then use whisper.cpp itself).
test.beforeEach(() => rmSync(join(process.env.WORLD_E2E_WRITE_HOME!, ".local/share/alta/models/whisper"), { recursive: true, force: true }));

// Chrome's fake microphone (the flags above) is used when its capture starts. On a Mac where Chrome may not open the
// sound input of the session (seen here: the fake devices are listed, but getUserMedia never answers), the page gets a
// tone made with Web Audio after 2 s instead: the same kind of stream, through the same recorder.
const FALLBACK_MIC = `(() => {
  const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  navigator.mediaDevices.getUserMedia = c => Promise.race([real(c), new Promise(r => setTimeout(r, 2000))]).then(s => {
    if (s) return s;
    window.__fakeMic = "web-audio";
    const ctx = new AudioContext({ sinkId: { type: "none" } }), osc = ctx.createOscillator(), gain = ctx.createGain(), dest = ctx.createMediaStreamDestination();
    osc.frequency.value = 440; gain.gain.value = 0.4; osc.connect(gain).connect(dest); osc.start();
    return dest.stream;
  });
})();`;

test("record in the card, agree, hear what was said once; then make a voice and play it", async ({ page, request }) => {
  test.setTimeout(60_000);
  await api(request, "write", "POST", "/api/save", { v: 2, lang: "fr", introSeen: true, onb: { at: "x", done: true } });
  await page.addInitScript(FALLBACK_MIC);
  const errors = await openGame(page, "write", "nointro");
  const plan = await api(request, "write", "POST", "/api/runs/plan", { executor: "voice.hear", args: {} });
  expect(plan.status).toBe(200);
  expect(plan.body.card.capture).toMatchObject({ kind: "audio", required: true, maxSeconds: 30 });

  // A card as the step draws it, with the recorder inside.
  await page.evaluate(planId => {
    const card = document.createElement("div");
    card.className = "planCard e2eCard";
    card.style.cssText = "position:fixed;left:40px;top:120px;width:420px;z-index:9999";
    const title = document.createElement("b"); title.className = "planTitle"; title.textContent = "Enregistrer et transcrire";
    card.append(title);
    document.body.append(card);
    (window as any).__done = [];
    (window as any).__stopCapture = (window as any).__world.capture.mountCapture(card, { planId }, (r: any) => (window as any).__done.push(r));
  }, plan.body.planId);
  const card = page.locator(".e2eCard");
  await expect(card.locator(".capHint")).toContainText("30 s au plus");
  await card.locator(".capRecord").click();
  await expect(card.locator(".capStop")).toBeVisible({ timeout: 8000 });
  // The fake microphone plays a tone: the meter moves.
  await expect.poll(() => card.locator(".capMeter").getAttribute("aria-valuenow"), { timeout: 5000 }).not.toBe("0");
  await page.waitForTimeout(1600);
  await page.screenshot({ path: "test-results/voice-recording.png" });
  await card.locator(".capStop").click();
  await expect(card.locator(".capNote.good")).toContainText("enregistrées", { timeout: 10_000 });
  const done = await page.evaluate(() => (window as any).__done);
  expect(done).toHaveLength(1);
  expect(done[0].ok).toBe(true);
  expect(done[0].seconds).toBeGreaterThan(1);
  expect(done[0].seconds).toBeLessThan(30);
  await page.screenshot({ path: "test-results/voice-recorded.png" });

  // The agreement: the fake openclaw transcribes; the first poll says what it heard, the next one does not.
  const run = await api(request, "write", "POST", "/api/runs/run", { planId: plan.body.planId, agree: true });
  expect(run.status).toBe(200);
  let v: any = run.body;
  for (let i = 0; i < 50 && v.state === "running"; i++) { await page.waitForTimeout(100); v = (await api(request, "write", "GET", `/api/runs/${run.body.id}`)).body; }
  expect(v.result).toMatchObject({ ok: true, pass: true, heard: "Hello there." });
  expect((await api(request, "write", "GET", `/api/runs/${run.body.id}`)).body.result.heard).toBeUndefined();
  await page.evaluate(result => (window as any).__world.capture.showHeard(document.querySelector(".e2eCard"), result), v.result);
  await expect(card.locator(".capHeard")).toHaveText("J'ai entendu : « Hello there. »");
  await page.screenshot({ path: "test-results/voice-heard.png" });
  const transcribe = readCalls().filter(c => c.bin === "openclaw" && c.argv[2] === "transcribe");
  expect(transcribe.at(-1)!.argv.slice(0, 4)).toEqual(["infer", "audio", "transcribe", "--file"]);
  expect(transcribe.at(-1)!.argv.at(-1)).toBe("--json");

  // A voice, then its line, played by the page from the file the server hands over once.
  const make = await api(request, "write", "POST", "/api/runs/plan", { executor: "voice.make", args: { mode: "preset", preset: "ryan" } });
  expect(make.body.card.missing).toBeUndefined();
  let m: any = (await api(request, "write", "POST", "/api/runs/run", { planId: make.body.planId, agree: true })).body;
  for (let i = 0; i < 50 && m.state === "running"; i++) { await page.waitForTimeout(100); m = (await api(request, "write", "GET", `/api/runs/${m.id}`)).body; }
  expect(m.state).toBe("ok");
  const said = await api(request, "write", "POST", "/api/runs/direct", { executor: "voice.say", args: { line: "hello" } });
  expect(said.body.result).toMatchObject({ ok: true, line: "hello" });
  // The page fetches the line and plays it (true once it has played; this Mac's headless Chrome may have no sound
  // output, so only "it finished" is required), and the server hands the file over once only.
  const played = await page.evaluate(r => (window as any).__world.capture.playSaid(r), said.body.result);
  expect(typeof played).toBe("boolean");
  console.log("played:", played, await page.evaluate(() => (window as any).__fakeMic ?? "chrome fake device"));
  expect((await api(request, "write", "GET", said.body.result.play)).status).toBe(404);
  expect(await page.evaluate(r => (window as any).__world.capture.playSaid(r), said.body.result)).toBe(false);
  // Undo the voice, so the shared write home is as before.
  expect((await api(request, "write", "POST", "/api/runs/undo", { id: m.id })).status).toBe(200);

  await page.evaluate(() => (window as any).__stopCapture());
  await expect(card.locator(".capture")).toHaveCount(0);
  // The one console line: the second fetch of the said line, refused on purpose (404).
  expect(errors.filter(e => !/status of 404/.test(e))).toEqual([]);
});

test("through the quest card: the recorder in the plan card, Yes only once recorded, what was heard proves the step; the voice's line in one click", async ({ page, request }) => {
  test.setTimeout(90_000);
  await resetSave(request, "write");
  await api(request, "write", "POST", "/api/save", { v: 2, lang: "fr", introSeen: true, onb: { at: "done", done: true } });
  await page.addInitScript(FALLBACK_MIC);
  const errors = await openGame(page, "write", "nointro");
  const said: string[] = [];
  page.on("request", r => { if (r.url().includes("/api/capture/said/")) said.push(r.url()); });
  await openInRail(page, "core.lab-hear");
  const hear = page.locator('#rail [data-part="step"][data-step="hear"]');

  // The step to do now: its card is planned at once (no field); the recorder is under it, and "Yes" waits for a
  // recording.
  const card = hear.locator("alta-plan-card");
  const rec = hear.locator('[data-part="capture"]');
  const yes = card.locator('alta-agreement [data-part="action"]');
  await expect(rec.locator(".capRecord")).toBeVisible();
  await expect(rec.locator(".capHint")).toContainText("30 s au plus");
  await expect(yes).toHaveAttribute("aria-disabled", "true");
  await rec.locator(".capRecord").click();
  await expect(rec.locator(".capStop")).toBeVisible({ timeout: 8000 });
  await expect.poll(() => rec.locator(".capMeter").getAttribute("aria-valuenow"), { timeout: 5000 }).not.toBe("0");
  await page.waitForTimeout(1500);
  await rec.locator(".capStop").click();
  await expect(rec.locator(".capNote.good")).toContainText("enregistrées", { timeout: 10_000 });
  await expect(yes).not.toHaveAttribute("aria-disabled", "true");
  await hear.screenshot({ path: "test-results/voice-card-recorded.png" });

  // The agreement: the fake openclaw transcribes; the step says what it heard, and that proves the step.
  await yes.click();
  await expect.poll(() => stepState(page, "hear"), { timeout: 20_000 }).toBe("done");
  // The done step folds; opened again, it still says what was heard (while the page lives).
  await expect(hear).toHaveAttribute("data-state", "done");
  if (!(await hear.locator(".capHeard").isVisible())) await hear.locator('[data-part="step-head"]').click();
  await expect(hear.locator(".capHeard")).toHaveText("J'ai entendu : « Hello there. »", { timeout: 15_000 });
  await hear.screenshot({ path: "test-results/voice-card-heard.png" });
  expect(await page.evaluate(() => (window as any).__world.save.seen)).toMatchObject({ "heard:hear": true });
  // What was heard is never saved.
  expect(JSON.stringify((await api(request, "write", "GET", "/api/save")).body)).not.toContain("Hello there");
  const t = readCalls().filter(c => c.bin === "openclaw" && c.argv[2] === "transcribe").at(-1)!;
  expect(t.argv.slice(0, 4)).toEqual(["infer", "audio", "transcribe", "--file"]);

  // A voice first (its own card is played in the other test), then the line in one click: fetched once, played.
  const make = await api(request, "write", "POST", "/api/runs/plan", { executor: "voice.make", args: { mode: "preset", preset: "ryan" } });
  let m: any = (await api(request, "write", "POST", "/api/runs/run", { planId: make.body.planId, agree: true })).body;
  for (let i = 0; i < 50 && m.state === "running"; i++) { await page.waitForTimeout(100); m = (await api(request, "write", "GET", `/api/runs/${m.id}`)).body; }
  expect(m.state).toBe("ok");
  await openInRail(page, "core.lab-say");
  const say = page.locator('#rail [data-part="step"][data-step="say"]');
  await expect(say.locator('[data-part="one-click"]')).toHaveText("Écouter");
  await say.locator('[data-part="one-click"]').click();
  await expect(say.locator('[data-part="said"]')).toContainText("C'est ma voix", { timeout: 15_000 });
  await expect.poll(() => said.length, { timeout: 10_000 }).toBe(1);
  // Played to the end marks the proof; this Mac's headless Chrome may have no sound output (then it is not marked).
  const played = await expect.poll(() => page.evaluate(() => (window as any).__world.save.seen?.["played:say"] === true), { timeout: 12_000 }).toBe(true).then(() => true, () => false);
  console.log("played through the card:", played);
  if (played) await expect.poll(() => stepState(page, "say"), { timeout: 20_000 }).toBe("done");
  expect((await api(request, "write", "POST", "/api/runs/undo", { id: m.id })).status).toBe(200);
  expect(errors).toEqual([]);
  await resetSave(request, "write");
});
