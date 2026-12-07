// Fake `openclaw gateway status [--require-rpc] [--json]`: the Gateway answers (exit 0) unless FAKE_OPENCLAW_GATEWAY=down
// (exit 1, as the real command does when its RPC probe fails). `gateway stop` (the fresh start, engine/scripts/install/
// alta-fresh-start) unloads ai.openclaw.gateway from the fake launchd ($WORLD_HOME/.fake-launchd.json). Any other
// `gateway` command is refused: the game never starts or installs the Gateway from here.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export default async ({ argv, env }) => {
  if (argv[0] === "stop") {
    const f = join(env.WORLD_HOME ?? "/nonexistent", ".fake-launchd.json");
    try { const s = JSON.parse(readFileSync(f, "utf8")); s.loaded = (s.loaded ?? []).filter(l => l !== "ai.openclaw.gateway"); writeFileSync(f, JSON.stringify(s)); } catch {}
    return { stdout: "Stopped LaunchAgent: gui/501/ai.openclaw.gateway\n" };
  }
  if (argv[0] !== "status") return { code: 2, stderr: "only `gateway status` and `gateway stop` are faked\n" };
  const up = env.FAKE_OPENCLAW_GATEWAY !== "down";
  if (argv.includes("--json")) return { code: up ? 0 : 1, stdout: JSON.stringify({ service: { loaded: true }, rpc: { ok: up } }) + "\n" };
  return up ? { stdout: "Gateway: running\nRPC probe: ok\n" } : { code: 1, stderr: "RPC probe: failed\n" };
};
