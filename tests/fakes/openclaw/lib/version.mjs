// The version the fake OpenClaw is at: the file $ALTA_USER_HOME/.fake-openclaw-version when a test (or `update --tag`)
// wrote one, else FAKE_OPENCLAW_VERSION, else 2026.12.2. `broken(what)`: is it the version FAKE_OPENCLAW_<what> names?
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const file = () => join(process.env.ALTA_USER_HOME ?? "/nonexistent", ".fake-openclaw-version");
export function version() { try { return readFileSync(file(), "utf8").trim(); } catch { return process.env.FAKE_OPENCLAW_VERSION ?? "2026.12.2"; } }
export const setVersion = v => writeFileSync(file(), v);
export const broken = what => process.env[`FAKE_OPENCLAW_${what}`] === version();
