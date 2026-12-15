#!/usr/bin/env node
// Builds the Mac app of Alta OS and its DMG (`npm run dist`, after `npm run build`), signed as well as this Mac allows.
// First, the apps built elsewhere (ALTA_APPS) are put next to this repository's (scripts/apps-compose.mjs):
//
//   Developer ID identity + App Store Connect key  → Developer ID, hardened runtime, app and DMG notarized + stapled
//   Developer ID identity only                     → Developer ID, hardened runtime, not notarized
//   nothing                                        → ad hoc signature, not notarized (as before)
//
// The settings come from ~/.alta-signing/env (mode 600, outside the repository) or the environment; docs/SIGNING.md.
// No secret is printed. The .p8 key is never read here: its path goes to Apple's notarytool, which reads it.
// Usage: node scripts/dist-mac.mjs [--dir]   (--dir: the .app only, no DMG, no notarization)
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { ROOT, childEnv, decide, describeKeyFile, findIdentities, loadSigningEnv } from "./signing-lib.mjs";

const dirOnly = process.argv.includes("--dir");
const composed = spawnSync(process.execPath, [join(ROOT, "scripts", "apps-compose.mjs")], { stdio: "inherit" });
if (composed.status !== 0) process.exit(composed.status ?? 1);
const { values, error: envError } = loadSigningEnv();
const plan = decide({ values, identities: findIdentities(), envError, keyFile: describeKeyFile(values) });

const LINES = {
  adhoc: `Signing: ad hoc, not notarized (${plan.why}; docs/SIGNING.md).`,
  signed: `Signing: Developer ID (team ${plan.identity?.team}), hardened runtime, NOT notarized (${plan.why}).`,
  notarized: `Signing: Developer ID (team ${plan.identity?.team}), hardened runtime, app and DMG notarized and stapled${dirOnly ? " (--dir: app only)" : ""}.`,
};
if (plan.mode === "error") {
  console.error(`Signing: stopped. ${plan.why}. Run \`npm run signing:check\` (docs/SIGNING.md).`);
  process.exit(1);
}
console.log(LINES[plan.mode]);

// The signing keychain. When the identity lives in a keychain of its own (~/.alta-signing/signing-2.keychain-db, its
// password in keychain-2-pass next to it, mode 600; docs/SIGNING.md), it is unlocked here, so that codesign never
// opens a password window. A wrong password stops the build instead of asking.
if (plan.mode !== "adhoc") unlockSigningKeychain();

function unlockSigningKeychain() {
  const dir = join(homedir(), ".alta-signing");
  const keychain = join(dir, "signing-2.keychain-db");
  const passFile = join(dir, "keychain-2-pass");
  if (!existsSync(keychain) || !existsSync(passFile)) return;
  const pass = readFileSync(passFile, "utf8").trim();
  const r = spawnSync("/usr/bin/security", ["unlock-keychain", "-p", pass, keychain], { stdio: ["ignore", "ignore", "pipe"] });
  if (r.status !== 0) {
    console.error(`Signing: stopped. ${keychain} did not unlock with ${passFile} (docs/SIGNING.md).`);
    process.exit(1);
  }
  console.log("Signing keychain unlocked.");
}

// The repository's electron-builder.yml stays the ad hoc build; a Developer ID build adds these on top of it.
const ENT = join(ROOT, "build", "entitlements.mac.plist");
const mac = plan.mode === "adhoc"
  ? { notarize: false }
  : {
      identity: plan.identity.hash,
      hardenedRuntime: true,
      gatekeeperAssess: false,
      entitlements: ENT,
      entitlementsInherit: ENT,
      notarize: plan.mode === "notarized",
    };
const config = { extends: join(ROOT, "electron-builder.yml"), mac, ...(plan.mode === "adhoc" ? {} : { dmg: { sign: true } }) };
const tmp = mkdtempSync(join(tmpdir(), "alta-dist-"));
const configFile = join(tmp, "electron-builder.json");
writeFileSync(configFile, JSON.stringify(config, null, 2));

// The `alta` command the server carries to update the catalog from the page (server/lib/catalog-update.mjs): its build,
// fresh, since the app holds no TypeScript of the command.
{
  const cli = spawnSync(process.execPath, [join(ROOT, "tools", "cli", "build.mjs")], { cwd: ROOT, stdio: "inherit" });
  if (cli.status !== 0) process.exit(cli.status ?? 1);
}

const env = childEnv(process.env, values, plan.mode);
const bin = join(ROOT, "node_modules", ".bin", "electron-builder");
const args = ["--config", configFile, "--mac", "--arm64", "--publish", "never", ...(dirOnly ? ["--dir"] : [])];
const r = spawnSync(bin, args, { cwd: ROOT, env, stdio: "inherit" });
rmSync(tmp, { recursive: true, force: true });
if (r.status !== 0) process.exit(r.status ?? 1);

// The DMG: electron-builder signed it (dmg.sign) but notarizes only the app. Submit it, wait, staple it.
if (plan.mode === "notarized" && !dirOnly) {
  const version = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).version;
  const dmg = join(ROOT, "dist-app", `Alta-OS-${version}-arm64.dmg`);
  const auth = ["--key", values.APPLE_API_KEY, "--key-id", values.APPLE_API_KEY_ID, "--issuer", values.APPLE_API_ISSUER];
  console.log("Notarizing the DMG (Apple usually answers in a few minutes)…");
  let out;
  try {
    out = JSON.parse(execFileSync("/usr/bin/xcrun", ["notarytool", "submit", dmg, ...auth, "--wait", "--output-format", "json"],
      { env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 16 * 1024 * 1024 }));
  } catch (e) {
    console.error(`DMG notarization failed: ${String(e.stderr || e.message).split("\n").filter(Boolean).slice(-3).join(" ")}`);
    process.exit(1);
  }
  if (out.status !== "Accepted") {
    console.error(`DMG notarization: ${out.status} (submission ${out.id}). Apple's log:`);
    try {
      console.error(execFileSync("/usr/bin/xcrun", ["notarytool", "log", out.id, ...auth], { env, encoding: "utf8" }));
    } catch { /* the status line above is enough to search for */ }
    process.exit(1);
  }
  console.log(`DMG notarized (submission ${out.id}).`);
  execFileSync("/usr/bin/xcrun", ["stapler", "staple", dmg], { stdio: "inherit" });
}

// Check what was built, against what this mode promises.
const v = spawnSync(process.execPath, [join(ROOT, "scripts", "signing-verify.mjs"), `--expect=${plan.mode}`, ...(dirOnly ? ["--dir"] : [])], { stdio: "inherit" });
process.exit(v.status ?? 1);
