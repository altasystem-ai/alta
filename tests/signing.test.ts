// Signing of the Mac app (scripts/signing-lib.mjs, docs/SIGNING.md): which build `npm run dist` makes, and that no
// secret leaks. Uses temp files only: the real Keychain and ~/.alta-signing are never touched.
import { describe, expect, it } from "vitest";
import { chmodSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
// @ts-ignore — plain ESM script
import { childEnv, decide, describeKeyFile, describeValues, loadSigningEnv, parseEnv, parseIdentities } from "../scripts/signing-lib.mjs";

const HASH = "A".repeat(40);
const FIND = `  1) ${HASH} "Developer ID Application: Alta System SAS (ABCDE12345)"
  2) ${"B".repeat(40)} "Apple Development: someone (ZZZZZ99999)"
     2 valid identities found`;
const ID = { hash: HASH, name: "Developer ID Application: Alta System SAS (ABCDE12345)", team: "ABCDE12345" };

function keyDir(mode = 0o600, keyId = "KEY1234567") {
  const d = mkdtempSync(join(tmpdir(), "alta-signing-test-"));
  const key = join(d, `AuthKey_${keyId}.p8`);
  writeFileSync(key, "not a real key");
  chmodSync(key, mode);
  return { d, key };
}
const full = (key: string) => ({ APPLE_API_KEY: key, APPLE_API_KEY_ID: "KEY1234567", APPLE_API_ISSUER: "00000000-1111-4222-8333-444444444444", APPLE_TEAM_ID: "ABCDE12345" });

describe("signing", () => {
  it("parses the env file, keeping only the known names", () => {
    const { values, ignored } = parseEnv(`# comment\nexport APPLE_API_KEY_ID="KEY1234567"\nAPPLE_TEAM_ID='ABCDE12345'\nOTHER=1\n`);
    expect(values).toEqual({ APPLE_API_KEY_ID: "KEY1234567", APPLE_TEAM_ID: "ABCDE12345" });
    expect(ignored).toEqual(["OTHER"]);
  });

  it("finds only Developer ID Application identities, with their team", () => {
    expect(parseIdentities(FIND)).toEqual([ID]);
    expect(parseIdentities("     0 valid identities found")).toEqual([]);
  });

  it("builds ad hoc when there is nothing, as before", () => {
    expect(decide({ values: {}, identities: [], force: undefined }).mode).toBe("adhoc");
    expect(decide({ values: {}, identities: [ID], force: "off" }).mode).toBe("adhoc");
  });

  it("signs without notarizing when there is an identity but no key", () => {
    const plan = decide({ values: {}, identities: [ID], force: undefined });
    expect(plan.mode).toBe("signed");
    expect(plan.identity.hash).toBe(HASH);
  });

  it("notarizes when the identity, the private key file and the ids are all there", () => {
    const { key } = keyDir();
    const values = full(key);
    expect(describeKeyFile(values).state).toBe("ok");
    expect(decide({ values, identities: [ID], keyFile: describeKeyFile(values), force: undefined }).mode).toBe("notarized");
  });

  it("stops on anything half set up instead of guessing", () => {
    const { key } = keyDir(0o644);
    const values = full(key);
    expect(decide({ values, identities: [ID], keyFile: describeKeyFile(values), force: undefined }).mode).toBe("error");
    expect(decide({ values: { APPLE_API_KEY_ID: "KEY1234567" }, identities: [ID], force: undefined }).mode).toBe("error");
    expect(decide({ values: full(key), identities: [], force: undefined }).mode).toBe("error");
    expect(decide({ values: { APPLE_TEAM_ID: "ZZZZZ99999" }, identities: [ID], force: undefined }).mode).toBe("error");
    expect(decide({ values: {}, identities: [ID, { ...ID, hash: "C".repeat(40) }], force: undefined }).mode).toBe("error");
  });

  it("refuses a key file inside the repository or named for another key", () => {
    const inRepo = describeKeyFile({ APPLE_API_KEY: join(process.cwd(), "package.json") });
    expect(inRepo.problems.join(" ")).toMatch(/inside the repository/);
    const { key } = keyDir(0o600, "OTHERKEY12");
    expect(describeKeyFile({ ...full(key) }).problems.join(" ")).toMatch(/does not match APPLE_API_KEY_ID/);
  });

  it("reads the env file only when it is private, and never reports a value", () => {
    const { d, key } = keyDir();
    const file = join(d, "env");
    writeFileSync(file, Object.entries(full(key)).map(([k, v]) => `${k}=${v}`).join("\n"));
    chmodSync(file, 0o644);
    expect(loadSigningEnv({ env: {}, file }).error).toMatch(/chmod 600/);
    chmodSync(file, 0o600);
    const { values, error } = loadSigningEnv({ env: {}, file });
    expect(error).toBeNull();
    expect(values.APPLE_API_KEY_ID).toBe("KEY1234567");
    const report = JSON.stringify(describeValues(values));
    for (const v of Object.values(full(key))) expect(report).not.toContain(v);
  });

  it("gives the credentials to the build only when notarizing, and never a debug logger", () => {
    const { key } = keyDir();
    const base = { PATH: "/usr/bin", DEBUG: "*", APPLE_API_KEY: "/elsewhere.p8", CSC_LINK: "x" };
    const adhoc = childEnv(base, full(key), "adhoc");
    expect(adhoc.APPLE_API_KEY).toBeUndefined();
    expect(adhoc.CSC_LINK).toBeUndefined();
    expect(adhoc.DEBUG).toBeUndefined();
    const notarized = childEnv(base, full(key), "notarized");
    expect(notarized.APPLE_API_KEY).toBe(key);
    expect(notarized.APPLE_TEAM_ID).toBeUndefined();
    expect(notarized.DEBUG).toBeUndefined();
  });
});
