// An automation its owner turned off stays off after an update of its chart (docs/standards/alta-chart-extensions-0.2.md §14,
// `paused`): one the chart's agent has, and one the main agent has, turned off in the app or by any other means; its
// text is the new version's all the same, and turned on again it is followed as before. In a temporary home with the
// fake OpenClaw and ALTA_SANDBOX=1.
import { writeShape } from "./helpers/charts";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";
import { automationId } from "../core/automations/automation";

const CHARTS = mkdtempSync(join(tmpdir(), "alta-charts-")), id = "two-notes", FOLDER = join(CHARTS, id);
const env = sandboxEnv(undefined, { ALTA_CHARTS: CHARTS });
Object.assign(process.env, env);
const HOME = realpathSync(env.ALTA_USER_HOME);
const mac = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "terminal", "audio", "keychain"] };
const T = (en: string) => ({ en, fr: en });
const KEYS = ["own-note", "main-note"];
const put = (version: string, text: string) => {
  mkdirSync(join(FOLDER, "agents/writer"), { recursive: true });
  writeFileSync(join(FOLDER, "agents/writer/SOUL.md"), "# Writer\n");
  writeFileSync(join(FOLDER, "note.md"), text);
  writeShape(FOLDER, { id, version, kind: "module", title: T("Two notes"), summary: T("Two notes a day."), author: "someone", license: "MIT", price: "free", origin: "community", privacy: "personal", locality: "local",
    support: { platforms: [{ os: "macos" }] }, capabilities: ["install"], space: { scope: "space" },
    agents: [{ id: "writer", name: T("Writer"), files: ["SOUL.md"], model: { id: "ollama/qwen3:8b" }, permissions: { tools: { allow: ["fs.read"], deny: ["shell.run"] } } }],
    automations: KEYS.map((key, i) => ({ key, agent: i ? "main" : "writer", title: T(key), schedule: { cron: "0 8 * * *", tz: "owner" }, spends: "none", message: "note.md" })),
    parts: [{ id: "writer", do: "agent.create", args: { agent: "writer" }, undo: "archive", proof: [{ type: "agent", id: "writer" }] },
      ...KEYS.map(key => ({ id: key, do: "automation.enable", args: { key }, undo: "auto", proof: [{ type: "automation", key, enabled: true }] }))],
    proofs: { ready: KEYS.map(key => ({ type: "automation", key, enabled: true })) } });
};
let R: any, G: any, AD: any, RT: any, S: any, engine: any;
const rec = () => JSON.parse(readFileSync(join(HOME, `.local/state/alta/spaces/default/charts/${id}/release.json`), "utf8"));
const now = async () => Object.fromEntries((await RT.call("openclaw", "automation.list", {}, "apply")).automations.filter((a: any) => KEYS.includes(a.key)).map((a: any) => [a.key, `${a.state} ${a.text}`]));
const update = async (version: string, text: string) => {
  put(version, text);
  const [row] = await R.updateDueCharts(mac, { drivable: G.servesPlan });
  expect(row).toMatchObject({ ok: true });
  const d = await AD.driveAgreed(id, { space: row.space, rewrite: row.rewrite, run: engine });
  R.updateDriven(id);
  expect(d.stopped).toBeUndefined();
};

beforeAll(async () => {
  mkdirSync(join(HOME, ".config/alta"), { recursive: true });
  writeFileSync(join(HOME, ".config/alta/system.toml"), `target = "m-test01"\n`);
  R = await import("../server/lib/releases.mjs" as any); G = await import("../server/game.mjs" as any);
  AD = await import("../server/charts/auto-drive.mjs" as any); RT = await import("../server/runtimes/index.mjs" as any);
  S = await import("../server/automations/index.mjs" as any);
  const C = await import("../server/charts/conditions.mjs" as any);
  const { createEngine } = await import("../server/runs/engine.mjs" as any);
  engine = createEngine({ caps: { install: true, setup: true }, host: mac, onStart: (r: any) => C.partStarted(r.tag), onEnd: (r: any) => { if (r.tag) void C.partEnded(r.tag, r); } });
  put("1.0.0", "One.");
  await R.consent({ id }, mac).catch((e: any) => { throw new Error(JSON.stringify(e.body ?? e.message)); });
  await AD.driveAgreed(id, { run: engine });
}, 60000);

it("an update turns nothing off, and nothing is said to be paused", async () => {
  expect(await now()).toEqual({ "own-note": "on One.", "main-note": "on One." });
  await update("1.1.0", "Two.");
  expect(await now()).toEqual({ "own-note": "on Two.", "main-note": "on Two." });
  expect(rec()).not.toHaveProperty("paused");
}, 60000);

it("turned off in the app: the chart still works, and an update writes them and leaves them off", async () => {
  for (const key of KEYS) await S.automations.turn(automationId(key), "off");
  expect(rec().paused).toEqual(KEYS);
  expect(await R.isReady(id, "default")).toBe(true);
  await update("1.2.0", "Three.");
  expect(await now()).toEqual({ "own-note": "off Three.", "main-note": "off Three." });
  expect(rec().paused).toEqual(KEYS);
}, 60000);

it("turned on again in the app, they stay on", async () => {
  for (const key of KEYS) await S.automations.turn(automationId(key), "on");
  expect(rec()).not.toHaveProperty("paused");
  await update("1.3.0", "Four.");
  expect(await now()).toEqual({ "own-note": "on Four.", "main-note": "on Four." });
}, 60000);

it("turned off outside the app: the same", async () => {
  for (const key of KEYS) await RT.call("openclaw", "automation.set", { key, state: "off" }, "apply");
  await update("1.4.0", "Five.");
  expect(await now()).toEqual({ "own-note": "off Five.", "main-note": "off Five." });
}, 60000);

it("a rollback leaves them off too", async () => {
  const r = R.rollback({ id }, mac);
  await AD.driveAgreed(id, { rewrite: [...KEYS, "writer"].map(x => `part-${x}`), run: engine });
  expect(r.ok).toBe(true);
  expect(await now()).toEqual({ "own-note": "off Four.", "main-note": "off Four." });
}, 60000);
