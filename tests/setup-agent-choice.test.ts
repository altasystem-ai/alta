// The agent chosen in the setup (the value `agent` of the chart alta-os) is the machine's runtime from that answer on:
// the release is bound to it, the engine is told it, and only what it provides is proposed or taken.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { hermesOpen } from "./helpers/hermes-open";
import { sandboxEnv } from "./helpers/server";

// Hermes is announced, not open yet: the server is run from a copy where it can be chosen.
const FAKES = join(import.meta.dirname, "fakes", "hermes"), home = mkdtempSync(join(tmpdir(), "alta-agent-choice-"));
const APP = hermesOpen(join(home, "app"));
Object.assign(process.env, sandboxEnv(home, { ALTA_HERMES: join(FAKES, "hermes"), ALTA_HERMES_INSTALLER: join(FAKES, "install") }));
const from = (file: string) => import(/* @vite-ignore */ pathToFileURL(join(APP, file)).href);
const R = await from("server/lib/releases.mjs");
const RT = await from("server/runtimes/index.mjs");
const { release } = await from("server/lib/charts.mjs");
const { connectionInputs } = await from("server/system/document.mjs");
const { partItems, partWords } = await from("server/exec/alta.mjs");
const { PROVIDERS } = await import("../core/charts/needs");
afterAll(() => rmSync(home, { recursive: true, force: true }));

const mac = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "audio", "keychain", "terminal", "local-device", "sudo"], machine: { memory: 64 * 2 ** 30, disk: 500 * 2 ** 30, cpu: 12, gpu: true } };
const choose = (agent: string) => R.answer({ id: "alta-os", value: "agent", answer: agent }, mac);
const offered = () => { const i = connectionInputs(); return [...PROVIDERS.filter(p => i.carries(p)).map(p => p.id), ...i.connectors.map((c: any) => c.id)]; };

describe("the agent chosen in the setup", () => {
  it("binds the release, the engine's environment and what is offered; changed again before the install, they follow", async () => {
    await R.consent({ id: "alta-os" }, mac);
    expect(RT.machineRuntime()).toBe("openclaw");
    expect(offered()).toEqual(expect.arrayContaining(["whatsapp", "slack", "discord", "telegram", "local-transcription"]));

    await choose("hermes");
    expect(RT.machineRuntime()).toBe("hermes");
    expect(release("alta-os").runtime.id).toBe("hermes");
    expect(RT.boundRuntime("alta-os")).toBe("hermes");
    expect(RT.runtimeEnv()).toMatchObject({ ALTA_RUNTIME: "hermes", ALTA_RUNTIME_HOME: join(home, ".hermes") });
    expect(offered()).toEqual(expect.arrayContaining(["telegram", "claude", "codex"]));
    for (const x of ["whatsapp", "slack", "discord", "local", "local-transcription"]) expect(offered(), x).not.toContain(x);
    await expect(R.answer({ id: "alta-os", need: "mind", provider: "local" }, mac)).rejects.toThrow(/local cannot be bound to mind here/);
    await expect(R.answer({ id: "alta-os", need: "mind", provider: "claude" }, mac)).resolves.toMatchObject({ provider: "claude" });

    await choose("openclaw");
    expect(RT.machineRuntime()).toBe("openclaw");
    expect(release("alta-os").runtime.id).toBe("openclaw");
    await expect(R.answer({ id: "alta-os", need: "mind", provider: "local" }, mac)).resolves.toMatchObject({ provider: "local" });
  });

  it("the plan card of a part names what is really installed", () => {
    const words = (rt: string) => ["machine", "mind", "tools", "memory", "agents", "map"].map(p => JSON.stringify([partWords(p, rt), partItems(p, null, undefined, rt)])).join("\n");
    expect(words("openclaw")).toMatch(/OpenClaw[\s\S]*Four agents/);
    expect(words("hermes")).not.toMatch(/OpenClaw|Four agents|guardian/);
  });
});
