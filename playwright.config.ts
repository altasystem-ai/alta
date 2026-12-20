import { defineConfig } from "@playwright/test";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { SERVERS } from "./tests/e2e/fixtures";

// Two servers, each in its own temporary home: the developer's machine is never read or written, and no test calls
// the real `openclaw` (ALTA_SANDBOX=1: the server refuses the real home and any program outside tests/fakes/).
//   demo   8799  the demo state, read only (no capability): every *.spec.ts
//   write  8798  the demo state with the capabilities on and the fake programs: every *.write.spec.ts
//   flows  8797  the flows of a temporary home, --allow-flows, the fake `claude`, the UI harness served with --ui:
//                 tests/flows-live/*.spec.ts (the Flows console's elements over the real /api/flows)
//   setup  8795  a blank Mac: an empty temporary home, the fakes without Claude Code and Codex, Alta OS's own page
//                 built and served with --ui: tests/setup-live/*.spec.ts (the whole setup, from its first question)
// Tests of one server share its save: they run one at a time.
// Created once by the runner; the workers, which load this file again, inherit them.
const demoHome = (process.env.ALTA_E2E_DEMO_HOME ??= mkdtempSync(join(tmpdir(), "world-e2e-")));
const writeHome = (process.env.ALTA_E2E_WRITE_HOME ??= mkdtempSync(join(tmpdir(), "world-e2e-write-")));
const flowsHome = (process.env.ALTA_E2E_FLOWS_HOME ??= mkdtempSync(join(tmpdir(), "world-e2e-flows-")));
const setupHome = (process.env.ALTA_E2E_SETUP_HOME ??= mkdtempSync(join(tmpdir(), "world-e2e-setup-")));
// ALTA_UI_PORT moves the UI library's harness (default 8796).
const UI_PORT = Number(process.env.ALTA_UI_PORT ?? 8796);
const UI_BASE = `http://127.0.0.1:${UI_PORT}`;
const FAKES = join(process.cwd(), "tests", "fakes");
// The host is an Apple silicon Mac (ALTA_HOST_OS, ALTA_HOST_ARCH, read only in the sandbox) on any machine, so the Mac
// flows run on a Linux runner too; ~/.config is the test home's, even where XDG_CONFIG_HOME is set (a CI runner). Its
// applications are the test home's Applications folder (ALTA_APP_DIRS), never the developer's /Applications.
export const sandbox = (home: string) => ({ ALTA_USER_HOME: home, ALTA_SANDBOX: "1", ALTA_APP_DIRS: join(home, "Applications"), ALTA_HOST_OS: "macos", ALTA_HOST_ARCH: "arm64", XDG_CONFIG_HOME: join(home, ".config"), ALTA_HOST_MACHINE: "cpu:8,memory:16Gi,disk:100Gi,gpu:1", ALTA_BIN_PATH: join(FAKES, "bin"), ALTA_OPENCLAW: join(FAKES, "openclaw", "openclaw"), FAKE_LOG: join(home, "calls.jsonl") });

// The write server plays one more quest, the test bench of "Do it" (tests/fixtures/do-it/lab.quests.json), added to
// the game it serves (ALTA_BRANCHES). Its programs: the fakes, except Codex (so "Install it first" has something to
// install), then what the fake Homebrew and the fake makers' installers put in the test home.
function writeServerEnv(home: string) {
  const game = join(home, "lab-game.json"), bin = join(home, "bin");
  if (!existsSync(game)) {
    const g = JSON.parse(readFileSync(join(process.cwd(), "content", "branches.json"), "utf8"));
    const lab = JSON.parse(readFileSync(join(process.cwd(), "tests", "fixtures", "do-it", "lab.quests.json"), "utf8"));
    g.schema = "alta.game/0.3";
    g.branches.find((b: { id: string }) => b.id === lab.branch).quests.push(...lab.quests);
    // And the sign-in templates' example pack, played with the practice program (tests/fakes/bin/alta-signin-practice).
    const practice = JSON.parse(readFileSync(join(process.cwd(), "examples", "signin", "practice.fragment.json"), "utf8"));
    g.branches.find((b: { id: string }) => b.id === practice.branch).quests.push(...practice.quests);
    writeFileSync(game, JSON.stringify(g));
  }
  // The fake Mac has the runtime's app, as it has its program (tests/fakes/openclaw): app.open { app: "runtime" } opens it.
  mkdirSync(join(home, "Applications", "OpenClaw.app"), { recursive: true });
  if (!existsSync(bin)) {
    mkdirSync(bin);
    for (const f of readdirSync(join(FAKES, "bin"))) if (f !== "codex") symlinkSync(join(FAKES, "bin", f), join(bin, f));
  }
  return { ALTA_BRANCHES: game, ALTA_BIN_PATH: [bin, join(home, ".fake-brew", "bin"), join(home, ".local", "bin")].join(delimiter), FAKE_BREW_STEP_MS: "500", FAKE_PRACTICE_WAIT_MS: "2500" };
}

// The write server's machine, the same wherever the tests run: what it recommends and asks depends on its memory (a
// runner of 16 GB has a little less than 16Gi, so the search of the memory would be proposed online).
const WRITE_MACHINE = "cpu:8,memory:24Gi,disk:200Gi,gpu:1";

// The blank Mac of the setup: 8 GB of memory (its memory's search is proposed online, with a key), no Claude Code, no
// Codex (their makers' fake installers put them in ~/.local/bin), no system map yet.
export function setupServerEnv(home: string, missing = ["codex", "claude"]) {
  const bin = join(home, "bin");
  if (!existsSync(bin)) {
    mkdirSync(bin);
    for (const f of readdirSync(join(FAKES, "bin"))) if (!missing.includes(f)) symlinkSync(join(FAKES, "bin", f), join(bin, f));
    writeFileSync(join(home, ".fake-database.json"), JSON.stringify({ databases: ["gbrain", "inngest"] }));
  }
  return {
    ALTA_HOST_MACHINE: "cpu:8,memory:8Gi,disk:100Gi,gpu:1", ALTA_MAP: join(home, "system-map.json"),
    ALTA_BIN_PATH: [bin, join(home, ".fake-brew", "bin"), join(home, ".local", "bin")].join(delimiter),
  };
}

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 30_000,
  workers: 1,
  use: { channel: process.env.PW_CHANNEL ?? "chrome", viewport: { width: 1400, height: 860 } },
  projects: [
    { name: "demo", testIgnore: /\.write\.spec\.ts$/, use: { baseURL: SERVERS.demo.base } },
    { name: "write", testMatch: /\.write\.spec\.ts$/, use: { baseURL: SERVERS.write.base } },
    // The UI library's harness (packages/ui/harness), on its own port: it never waits for the game's servers' ports.
    { name: "ui", testDir: "tests/ui", snapshotPathTemplate: "tests/ui/__shots__/{arg}{ext}", use: { baseURL: UI_BASE } },
    // The Flows console end to end: the library's elements, built into the harness, over the real server's routes.
    { name: "flows", testDir: "tests/flows-live", use: { baseURL: SERVERS.flows.base } },
    // Alta OS's setup end to end: its own page over the real server, on a blank Mac played by the fakes.
    { name: "setup", testDir: "tests/setup-live", use: { baseURL: SERVERS.setup.base } },
  ],
  webServer: [
    {
      command: `node server/server.mjs --demo --port ${SERVERS.demo.port}`,
      url: `${SERVERS.demo.base}/index.html`,
      env: { ...sandbox(demoHome), ALTA_TOKEN: SERVERS.demo.token },
      reuseExistingServer: false,
    },
    {
      command: `node server/server.mjs --demo --port ${SERVERS.write.port} --allow-ask --allow-install --allow-setup --allow-forge`,
      url: `${SERVERS.write.base}/index.html`,
      env: { ...sandbox(writeHome), ...writeServerEnv(writeHome), ALTA_HOST_MACHINE: WRITE_MACHINE, ALTA_TOKEN: SERVERS.write.token },
      reuseExistingServer: false,
    },
    {
      // The harness built into the test home and served by the server itself (--ui), so its requests pass the server's
      // Host and Origin checks; the two example flows added (alta-flow add), not approved yet.
      command: [
        `node node_modules/vite/bin/vite.js build --config packages/ui/harness/vite.config.ts --outDir ${join(flowsHome, "ui")} --emptyOutDir --logLevel error`,
        "node server/flows/cli.mjs add examples/flow/translate-review",
        "node server/flows/cli.mjs add examples/flow/course-localization",
        `node server/server.mjs --port ${SERVERS.flows.port} --allow-flows --ui ${join(flowsHome, "ui")}`,
      ].join(" && "),
      url: `${SERVERS.flows.base}/index.html`,
      env: {
        ...sandbox(flowsHome), TMPDIR: flowsHome, ALTA_TOKEN: SERVERS.flows.token, ALTA_FLOWS_HOME: join(flowsHome, "flows"),
        ALTA_FLOW_AGENTS: "claude", ALTA_FLOW_CLAUDE: join(FAKES, "flow-agent", "claude"),
      },
      timeout: 120_000,
      reuseExistingServer: false,
    },
    {
      command: [
        `node node_modules/vite/bin/vite.js build --config desktop/vite.config.ts --outDir ${join(setupHome, "ui")} --emptyOutDir --logLevel error`,
        `node server/server.mjs --port ${SERVERS.setup.port} --allow-ask --allow-install --allow-setup --allow-flows --ui ${join(setupHome, "ui")}`,
      ].join(" && "),
      url: `${SERVERS.setup.base}/index.html`,
      env: { ...sandbox(setupHome), ...setupServerEnv(setupHome), ALTA_TOKEN: SERVERS.setup.token },
      timeout: 120_000,
      reuseExistingServer: false,
    },
    {
      command: `node node_modules/vite/bin/vite.js --config packages/ui/harness/vite.config.ts --bypass-lock`,
      url: `${UI_BASE}/index.html`,
      env: { ALTA_UI_PORT: String(UI_PORT), ...(process.env.ALTA_UI_FONTS ? { ALTA_UI_FONTS: process.env.ALTA_UI_FONTS } : {}) },
      reuseExistingServer: false,
    },
  ],
});
