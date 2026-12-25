// Fake `openclaw gateway status [--require-rpc] [--json]`: the Gateway answers (exit 0) unless FAKE_OPENCLAW_GATEWAY=down
// (exit 1, as the real command does when its RPC probe fails) or FAKE_OPENCLAW_NOSTART names its version. `gateway stop` (the fresh start, engine/scripts/install/
// alta-fresh-start; runtime.bind with --force) unloads ai.openclaw.gateway from the fake launchd
// ($ALTA_USER_HOME/.fake-launchd.json); `gateway start` and `gateway restart` (runtime.bind, after the sign-in) load it
// again (only when that file exists: a test without a fake launchd only sees the call). `gateway call web.login.start`
// and `web.login.wait` play WhatsApp's QR login as the plugin answers it (../lib/whatsapp-login.mjs); the
<<<<<<< HEAD
// methods of Alta's own plugin: ../lib/whatsapp-link.mjs; `gateway call channels.start`: ../lib/channel-stop.mjs. Any other `gateway`
=======
// methods of Alta's own plugin: ../lib/whatsapp-link.mjs. `gateway call sessions.create` makes the session a flow's step
// works in, rooted in its `cwd` (refused, as by OpenClaw 2026.12.20, when that folder is not there). Any other `gateway`
>>>>>>> cf85a7b56281fc8188c3e1550a96fcdbb15da3d6
// command is refused: the game never installs the Gateway from here.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { broken } from "../lib/version.mjs";
import { linkCall } from "../lib/whatsapp-link.mjs";
import { channelStart } from "../lib/channel-stop.mjs";
import { webLogin } from "../lib/whatsapp-login.mjs";

const LABEL = "ai.openclaw.gateway";
function launchd(env, change) {
  const f = join(env.ALTA_USER_HOME ?? "/nonexistent", ".fake-launchd.json");
  try { const s = JSON.parse(readFileSync(f, "utf8")); s.loaded = change((s.loaded ?? []).filter(l => l !== LABEL)); writeFileSync(f, JSON.stringify(s)); } catch {}
}

export default async ({ argv, env }) => {
  // Out of a terminal the real one stops only with --force ("requires --force when not run in a terminal").
  if (argv[0] === "stop" && !argv.includes("--force") && env.FAKE_TTY !== "1") return { code: 1, stderr: "Error: gateway stop asks for confirmation; pass --force when not run in a terminal.\n" };
  if (argv[0] === "stop") {
    launchd(env, l => l);
    return { stdout: `Stopped LaunchAgent: gui/501/${LABEL}\n` };
  }
  if (argv[0] === "start" || argv[0] === "restart") {
    launchd(env, l => [...l, LABEL]);
    if (argv[0] === "restart") try { writeFileSync(join(env.ALTA_USER_HOME ?? "/nonexistent", ".fake-openclaw-restarted"), "1"); } catch {}
    // The Gateway loads Alta's plugin again (link.json, runtimes/openclaw/plugin/spool.mjs), when it is there.
    const link = join(env.ALTA_USER_HOME ?? "/nonexistent", ".openclaw", "alta", "link.json");
    if (argv[0] === "restart") try { writeFileSync(link, JSON.stringify({ ...JSON.parse(readFileSync(link, "utf8")), at: new Date().toISOString() })); } catch {}
    return { stdout: `${argv[0] === "start" ? "Started" : "Restarted"} LaunchAgent: gui/501/${LABEL}\n` };
  }
  if (argv[0] === "call" && argv[1]?.startsWith("alta-link.whatsapp.")) return linkCall({ argv, env });
<<<<<<< HEAD
  if (argv[0] === "call" && argv[1] === "channels.start") return channelStart({ argv, env });
=======
  if (argv[0] === "call" && argv[1] === "sessions.create") {
    const { key, cwd } = JSON.parse(argv[argv.indexOf("--params") + 1]);
    if (!existsSync(cwd)) return { code: 1, stdout: JSON.stringify({ ok: false, error: { message: `sessions.create cwd is unavailable: ENOENT: no such file or directory, realpath '${cwd}'` } }) + "\n" };
    return { stdout: JSON.stringify({ ok: true, key, entry: { sessionRoot: cwd, spawnedCwd: cwd } }) + "\n" };
  }
>>>>>>> cf85a7b56281fc8188c3e1550a96fcdbb15da3d6
  if (argv[0] === "call") return webLogin({ argv, env });
  if (argv[0] !== "status") return { code: 2, stderr: "only `gateway status`, `stop`, `start` and `restart` are faked\n" };
  const up = env.FAKE_OPENCLAW_GATEWAY !== "down" && !broken("NOSTART");
  if (argv.includes("--json")) return { code: up ? 0 : 1, stdout: JSON.stringify({ service: { loaded: true }, rpc: { ok: up } }) + "\n" };
  return up ? { stdout: "Gateway: running\nRPC probe: ok\n" } : { code: 1, stderr: "RPC probe: failed\n" };
};
