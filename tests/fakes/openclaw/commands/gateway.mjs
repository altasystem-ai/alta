// Fake `openclaw gateway status [--require-rpc] [--json]`: the Gateway answers (exit 0) unless FAKE_OPENCLAW_GATEWAY=down
// (exit 1, as the real command does when its RPC probe fails). Any other `gateway` command is refused: the game never
// starts, stops or installs the Gateway from here.
export default async ({ argv, env }) => {
  if (argv[0] !== "status") return { code: 2, stderr: "only `gateway status` is faked\n" };
  const up = env.FAKE_OPENCLAW_GATEWAY !== "down";
  if (argv.includes("--json")) return { code: up ? 0 : 1, stdout: JSON.stringify({ service: { loaded: true }, rpc: { ok: up } }) + "\n" };
  return up ? { stdout: "Gateway: running\nRPC probe: ok\n" } : { code: 1, stderr: "RPC probe: failed\n" };
};
