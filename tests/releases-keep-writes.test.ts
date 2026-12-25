// The release record keeps what is written into it while an answer, an agreement or a proof waits
// (server/lib/releases.mjs): two answers given at once, a part's condition during an answer, two agreements given at
// once, a pin during an upgrade; and a rollback keeps the channel group. In a temporary home with ALTA_SANDBOX=1.
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";

const CHARTS = mkdtempSync(join(tmpdir(), "alta-charts-")), FOLDER = join(CHARTS, "two-questions");
const env = sandboxEnv(undefined, { ALTA_CHARTS: CHARTS });
Object.assign(process.env, env);
const HOME = realpathSync(env.ALTA_USER_HOME);
const mac = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "terminal", "audio", "keychain"] };
const T = (en: string) => ({ en, fr: en });
const chart = (version: string) => ({
  schema: "alta.chart/engine", id: "two-questions", version, kind: "agent", title: T("Two questions"), summary: T("It asks two things."),
  author: "someone", license: "MIT", price: "free", origin: "community", privacy: "personal", locality: "local",
  source: { git: "https://example.invalid/you/two-questions", commit: "0".repeat(40), sha256: "0".repeat(64) },
  support: { platforms: [{ os: "macos" }] }, capabilities: ["install"], space: { scope: "space" },
  values: Object.fromEntries(["first", "second"].map(v => [v, { kind: "text", label: T(v), pattern: "^[a-z]{1,20}$" }])),
  agents: [{ id: "asker", name: T("Asker"), files: ["SOUL.md"], model: { id: "ollama/qwen3:8b" }, permissions: { tools: { allow: ["fs.read"], deny: ["shell.run"] } } }],
  parts: [{ id: "agent", do: "agent.create", args: { agent: "asker" }, undo: "archive", proof: [{ type: "agent", id: "asker" }] }],
  proofs: { ready: [{ type: "agent", id: "asker" }] },
});
const put = (version: string) => { mkdirSync(join(FOLDER, "agents/asker"), { recursive: true }); writeFileSync(join(FOLDER, "agents/asker/SOUL.md"), "# Asker\n"); writeFileSync(join(FOLDER, "chart.json"), JSON.stringify(chart(version))); };
const space = "atelier", id = "two-questions";
const file = join(HOME, ".local/state/alta/spaces/atelier/charts/two-questions/release.json");
const rec = () => JSON.parse(readFileSync(file, "utf8"));
const reason = async (p: Promise<unknown>) => { try { await p; return "ok"; } catch (e: any) { return e.body?.reason ?? e.body?.error ?? e.message; } };
let R: any;

beforeAll(async () => {
  mkdirSync(join(HOME, ".config/alta"), { recursive: true });
  writeFileSync(join(HOME, ".config/alta/system.toml"), `target = "m-test01"\n`);
  writeFileSync(join(HOME, ".config/alta/spaces.json"), JSON.stringify({ format: "alta.spaces/0.1", spaces: ["default", "atelier"].map(x => ({ id: x, title: x, createdAt: "2026-12-14T01:00:00Z" })) }));
  put("0.1.0");
  R = await import("../server/lib/releases.mjs" as any);
}, 60000);

describe("a release keeps every write", () => {
  beforeEach(() => put("0.1.0"));

  it("two agreements given at once make one revision", async () => {
    const both = await Promise.all([R.consent({ id, space }, mac), R.consent({ id, space }, mac)]);
    expect(both.map((x: any) => x.written).sort()).toEqual([false, true]);
    expect(rec().revision).toBe(1);
  });

  it("two answers given at once are both kept, and a part's condition written meanwhile", async () => {
    const answers = [R.answer({ id, space, value: "first", answer: "one" }, mac), R.answer({ id, space, value: "second", answer: "two" }, mac)];
    R.setPartCondition(id, "part-agent", { state: "Running" }, { space });
    await Promise.all(answers);
    expect(rec().values).toEqual({ first: "one", second: "two" });
    expect(rec().conditions["part-agent"]).toMatchObject({ state: "Running" });
  });

  it("a pin put while an upgrade waits is not undone by it", async () => {
    put("0.2.0");
    const up = R.admit({ id, space, values: { first: "one", second: "two" } }, mac, { drivable: async () => { R.pin(id, "kept as it is", space); return true; } });
    expect(await reason(up)).toBe("Stale");
    expect(rec()).toMatchObject({ version: "0.1.0", pinned: true });
    R.unpin(id, space);
  });

  it("a rollback keeps the channel group of the instance", async () => {
    put("0.2.0");
    await R.admit({ id, space, values: { first: "one", second: "two" } }, mac);
    writeFileSync(file, JSON.stringify({ ...rec(), talk: { channel: "team" } }));
    expect(R.rollback({ id, space }, mac)).toMatchObject({ version: "0.1.0" });
    expect(rec()).toMatchObject({ version: "0.1.0", talk: { channel: "team" } });
  });
});
