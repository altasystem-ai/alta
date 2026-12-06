#!/usr/bin/env node
// Signs this example's index.json with a throwaway key, for the tests and the docs: writes index.json.sig and the public
// half, repo-key.pub. The private key lives in a temporary folder for the time of one `alta repo sign`, then is
// deleted: nobody holds it, so nobody can sign anything else with this public key. Run it again after rebuilding
// index.json (the signature covers its exact bytes):
//
//   node examples/charts-repo/sign-fixture.mjs
import { execFileSync } from "node:child_process";
import { generateKeyPairSync } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ALTA = join(HERE, "..", "..", "tools", "cli", "bin", "alta.mjs");
const tmp = mkdtempSync(join(tmpdir(), "alta-fixture-key-"));
try {
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  writeFileSync(join(tmp, "repo.key"), privateKey.export({ format: "pem", type: "pkcs8" }), { mode: 0o600 });
  writeFileSync(join(HERE, "repo-key.pub"), publicKey.export({ format: "pem", type: "spki" }));
  execFileSync(process.execPath, [ALTA, "repo", "sign", join(HERE, "index.json"), "--key", join(tmp, "repo.key")], { stdio: "inherit" });
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
