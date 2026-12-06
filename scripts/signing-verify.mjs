#!/usr/bin/env node
// Checks the built Mac app and DMG (`npm run signing:verify`; run by `npm run dist` at the end). docs/SIGNING.md.
//   codesign --verify --deep --strict   the signature seals the whole bundle, every nested binary included
//   codesign -dv                         who signed it, hardened runtime, team
//   every Mach-O file in the bundle is signed (an unsigned one is what notarization rejects)
//   spctl -a -vv -t exec                 what Gatekeeper says of the app (accepted only once notarized)
//   xcrun stapler validate               the notarization ticket is stapled (app and DMG)
// Usage: node scripts/signing-verify.mjs [--expect=adhoc|signed|notarized] [--dir]
// Without --expect it reports and judges by what it finds. It fails when a check the mode promises does not pass.
import { spawnSync } from "node:child_process";
import { existsSync, openSync, readSync, closeSync, readdirSync, lstatSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./signing-lib.mjs";

const arg = name => process.argv.find(a => a.startsWith(`--${name}=`))?.split("=")[1];
let expect = arg("expect");
const dirOnly = process.argv.includes("--dir");
const version = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).version;
const APP = join(ROOT, "dist-app", "mac-arm64", "Alta World.app");
const DMG = join(ROOT, "dist-app", `Alta-World-${version}-arm64.dmg`);

const run = (bin, args) => {
  const r = spawnSync(bin, args, { encoding: "utf8" });
  return { ok: r.status === 0, out: `${r.stdout || ""}${r.stderr || ""}`.trim() };
};
const last = s => s.split("\n").filter(Boolean).slice(-1)[0] || "";

if (!existsSync(APP)) {
  console.error(`No app at ${APP}: run \`npm run dist\` first.`);
  process.exit(1);
}

// What the app is signed with.
const info = run("/usr/bin/codesign", ["-dv", "--verbose=4", APP]);
const adhoc = /Signature=adhoc/.test(info.out);
const team = /TeamIdentifier=(\S+)/.exec(info.out)?.[1];
const runtime = /flags=0x[0-9a-f]+\([^)]*runtime[^)]*\)/.test(info.out);
const authority = /Authority=(Developer ID Application: [^\n]+)/.exec(info.out)?.[1];
const stapledApp = run("/usr/bin/xcrun", ["stapler", "validate", APP]);
if (!expect) expect = adhoc ? "adhoc" : stapledApp.ok ? "notarized" : "signed";
console.log(`App: ${adhoc ? "ad hoc signature" : authority || "signed"}${team && team !== "not" ? `, team ${team}` : ""}, hardened runtime ${runtime ? "on" : "off"} (expected: ${expect}).`);

let failed = 0;
const check = (name, r, required, note = "") => {
  const mark = r.ok ? "ok  " : required ? "FAIL" : "--  ";
  if (!r.ok && required) failed++;
  console.log(`  ${mark} ${name}${r.ok ? "" : `: ${last(r.out)}`}${!r.ok && !required && note ? ` (${note})` : ""}`);
};

// Every Mach-O file of the bundle (outside the frameworks, which codesign --deep already covers one by one).
function machO(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = lstatSync(p);
    if (st.isSymbolicLink()) continue;
    if (st.isDirectory()) { if (name !== "Frameworks") machO(p, out); continue; }
    if (!st.isFile() || st.size < 4) continue;
    const fd = openSync(p, "r");
    const b = Buffer.alloc(4);
    readSync(fd, b, 0, 4, 0);
    closeSync(fd);
    const m = b.readUInt32BE(0);
    if ([0xfeedface, 0xfeedfacf, 0xcefaedfe, 0xcffaedfe, 0xcafebabe, 0xbebafeca].includes(m)) out.push(p);
  }
  return out;
}

const signedMode = expect !== "adhoc";
check("codesign --verify --deep --strict (app)", run("/usr/bin/codesign", ["--verify", "--deep", "--strict", "--verbose=2", APP]), true);
const bins = machO(join(APP, "Contents"));
const unsigned = bins.filter(b => !run("/usr/bin/codesign", ["--verify", "--strict", b]).ok);
check(`every Mach-O file outside Frameworks is signed (${bins.length} found)`, { ok: unsigned.length === 0, out: `unsigned: ${unsigned.map(b => b.slice(APP.length + 1)).join(", ")}` }, true);
check("Developer ID signature, hardened runtime", { ok: !adhoc && !!authority && runtime, out: adhoc ? "ad hoc signature" : `authority ${authority || "?"}, runtime ${runtime}` }, signedMode, "ad hoc build");
check("spctl -a -vv -t exec (app)", run("/usr/sbin/spctl", ["-a", "-vv", "-t", "exec", APP]), expect === "notarized", "Gatekeeper accepts only a notarized Developer ID app");
check("xcrun stapler validate (app)", stapledApp, expect === "notarized", "not notarized");

if (!dirOnly) {
  if (!existsSync(DMG)) {
    check("DMG present", { ok: false, out: `no ${DMG}` }, true);
  } else {
    check("codesign --verify --strict (DMG)", run("/usr/bin/codesign", ["--verify", "--strict", "--verbose=2", DMG]), signedMode, "the ad hoc DMG is not signed");
    check("spctl -a -vv -t open (DMG)", run("/usr/sbin/spctl", ["-a", "-vv", "-t", "open", "--context", "context:primary-signature", DMG]), expect === "notarized", "not notarized");
    check("xcrun stapler validate (DMG)", run("/usr/bin/xcrun", ["stapler", "validate", DMG]), expect === "notarized", "not notarized");
  }
}

console.log(failed ? `Verify: ${failed} check(s) failed.` : `Verify: everything ${{ adhoc: "an ad hoc", signed: "a Developer ID (not notarized)", notarized: "a notarized" }[expect] || expect} build promises is there.`);
process.exit(failed ? 1 : 0);
