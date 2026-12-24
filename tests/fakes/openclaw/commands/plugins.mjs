// Fake `openclaw plugins …`, as OpenClaw 2026.12.12 documents it (docs/cli/plugins/install.md). The plugins added
// live in $ALTA_USER_HOME/.fake-openclaw-plugins.json (first filled from FAKE_OPENCLAW_PLUGINS, a comma list of channel
// ids). Never the real OpenClaw.
//   plugins install @openclaw/<id>   adds the plugin; one already there stops with a pointer to `plugins update`, like
//                                    the real one; FAKE_OPENCLAW_PLUGIN_FAIL=1 plays a catalog that does not answer
//   plugins install <folder> --force --accept-capabilities   a plugin of this machine (Alta's `alta-link`): copied in
//                                    ~/.openclaw/extensions/<id>, and loaded by the running Gateway, which the caller
//                                    plays (link.json carries its pid). Without the two flags the real one asks, so
//                                    out of a terminal it stops
//   plugins list [--json]
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { isAbsolute, join } from "node:path";

const file = env => (env.ALTA_USER_HOME ? join(env.ALTA_USER_HOME, ".fake-openclaw-plugins.json") : null);
/** The channel ids whose plugin is on the fake machine. */
export function installed(env) {
  const f = file(env);
  if (f && existsSync(f)) return JSON.parse(readFileSync(f, "utf8"));
  return String(env.FAKE_OPENCLAW_PLUGINS ?? "").split(",").filter(Boolean);
}

export default async ({ argv, env }) => {
  const [sub, spec] = argv;
  if (sub === "list") {
    const ids = installed(env);
    return { stdout: argv.includes("--json") ? JSON.stringify({ plugins: ids.map(id => ({ id, enabled: true })) }) + "\n" : ids.join("\n") + "\n" };
  }
  if (sub === "install" && isAbsolute(spec ?? "")) {
    if (!argv.includes("--force") || !argv.includes("--accept-capabilities")) return { code: 1, stderr: "Error: this plugin asks for confirmation; pass --force and --accept-capabilities.\n" };
    if (env.FAKE_OPENCLAW_PLUGIN_FAIL === "1") return { code: 1, stderr: "Plugin installation blocked\n" };
    const state = join(env.ALTA_USER_HOME ?? "/nonexistent", ".openclaw"), { name, version } = JSON.parse(readFileSync(join(spec, "package.json"), "utf8"));
    cpSync(spec, join(state, "extensions", name), { recursive: true });
    mkdirSync(join(state, "alta"), { recursive: true });
    // The real one writes the plugin in its config, which makes the file when there is none.
    if (!existsSync(join(state, "openclaw.json"))) writeFileSync(join(state, "openclaw.json"), "{}");
    if (env.FAKE_OPENCLAW_GATEWAY !== "down") writeFileSync(join(state, "alta", "link.json"), JSON.stringify({ version, pid: process.ppid, at: new Date().toISOString() }) + "\n");
    return { stdout: `Installed plugin: ${name}\n` };
  }
  if (sub === "install") {
    const m = /^@openclaw\/([a-z]+)$/.exec(spec ?? "");
    if (!m) return { code: 1, stderr: "fake openclaw: unknown plugin\n" };
    if (env.FAKE_OPENCLAW_PLUGIN_FAIL === "1") return { code: 1, stderr: "ClawHub did not answer\n" };
    const ids = installed(env);
    if (ids.includes(m[1])) return { code: 1, stderr: `Plugin ${m[1]} is already installed. Use plugins update ${m[1]}.\n` };
    const f = file(env);
    if (f) writeFileSync(f, JSON.stringify([...ids, m[1]]));
    return { stdout: `Installed plugin ${m[1]}\n` };
  }
  return { code: 2, stderr: "fake openclaw: unknown plugins command\n" };
};
