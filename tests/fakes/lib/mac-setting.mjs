// The fake `pmset`, `fdesetup` and `defaults` of a restart after a power cut (server/lib/restart.mjs): read only. Each
// prints $ALTA_USER_HOME/.fake-<program>, or what a Mac says where nothing is set. Any other argument is refused.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fails, logCall } from "./fake.mjs";

const ONLY = {
  pmset: ["-g", "custom"],
  fdesetup: ["status"],
  defaults: ["read", "/Library/Preferences/com.apple.loginwindow", "autoLoginUser"],
};
const UPDATES = ["read", "/Library/Preferences/com.apple.SoftwareUpdate"];
const DEFAULT = {
  pmset: "AC Power:\n Sleep On Power Button 1\n autorestart          0\n womp                 1\n sleep                0\n",
  fdesetup: "FileVault is On.\n",
};

export function main(name) {
  const argv = process.argv.slice(2);
  logCall(name, argv);
  // The software update settings, which the fake osascript writes ($ALTA_USER_HOME/.fake-software-update.json).
  if (name === "defaults" && argv.join(" ") === UPDATES.join(" ")) {
    let v = {};
    try { v = JSON.parse(readFileSync(join(process.env.ALTA_USER_HOME ?? "", ".fake-software-update.json"), "utf8")); } catch {}
    process.stdout.write(`{\n${Object.entries(v).map(([k, on]) => `    ${k} = ${on ? 1 : 0};\n`).join("")}    LastResultCode = 2;\n}\n`);
    return;
  }
  if (fails(name, argv[0]) || argv.join(" ") !== ONLY[name].join(" ")) { process.stderr.write(`fake ${name}: refused\n`); process.exit(64); }
  const file = join(process.env.ALTA_USER_HOME ?? "", `.fake-${name}`);
  if (existsSync(file)) process.stdout.write(readFileSync(file, "utf8"));
  else if (name in DEFAULT) process.stdout.write(DEFAULT[name]);
  else { process.stderr.write("The domain/default pair of (/Library/Preferences/com.apple.loginwindow, autoLoginUser) does not exist\n"); process.exit(1); }
}
