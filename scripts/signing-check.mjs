#!/usr/bin/env node
// `npm run signing:check`: is this Mac ready to sign and notarize the Mac app? Prints no secret and no id:
// only "set", "missing", "bad format", file modes, and the name of the Developer ID identity (it is public: it is in
// every app it signs). docs/SIGNING.md.
import { spawnSync } from "node:child_process";
import { ENV_FILE, SIGNING_DIR, decide, describeKeyFile, describeValues, fileMode, findIdentities, loadSigningEnv } from "./signing-lib.mjs";

const { values, file, error } = loadSigningEnv();
const identities = findIdentities();
const keyFile = describeKeyFile(values);
const ids = describeValues(values);
const tool = name => spawnSync("/usr/bin/xcrun", ["--find", name], { encoding: "utf8" }).status === 0;

console.log("Developer ID Application identity (login Keychain, `security find-identity -v -p codesigning`):");
if (!identities.length) console.log("  none");
for (const i of identities) console.log(`  ${i.name}`);

const dir = fileMode(SIGNING_DIR, { want: 0o700 });
console.log(`\n${SIGNING_DIR}: ${dir.exists ? `present, mode ${dir.mode}${dir.private ? "" : " (should be 700: chmod 700 " + SIGNING_DIR + ")"}` : "absent"}`);
console.log(`${ENV_FILE}: ${file.exists ? `present, mode ${file.mode}${file.private ? (file.exact ? "" : " (600 recommended)") : " (NOT private: chmod 600 " + ENV_FILE + ")"}` : "absent"}`);
if (file.ignored.length) console.log(`  ignored names: ${file.ignored.join(", ")} (only APPLE_API_KEY, APPLE_API_KEY_ID, APPLE_API_ISSUER, APPLE_TEAM_ID, CSC_NAME are read)`);

console.log("\nApp Store Connect API key (notarization):");
console.log(`  APPLE_API_KEY (the .p8 file): ${keyFile.state}${keyFile.mode ? `, mode ${keyFile.mode}` : ""}`);
for (const p of keyFile.problems) console.log(`    - ${p}`);
for (const [k, s] of Object.entries(ids)) console.log(`  ${k}: ${s}`);
if (values.CSC_NAME) console.log("  CSC_NAME: set (chooses the identity)");

console.log(`\nApple tools: notarytool ${tool("notarytool") ? "ok" : "MISSING (install the Xcode command line tools)"}, stapler ${tool("stapler") ? "ok" : "MISSING"}`);

const plan = decide({ values, identities, envError: error, keyFile });
const what = {
  notarized: "Developer ID + hardened runtime, app and DMG notarized and stapled",
  signed: `Developer ID + hardened runtime, NOT notarized (${plan.why})`,
  adhoc: `ad hoc signature, not notarized, as before (${plan.why})`,
  error: `stops: ${plan.why}`,
}[plan.mode];
console.log(`\nNext \`npm run dist\`: ${what}.`);
process.exit(plan.mode === "error" ? 1 : 0);
