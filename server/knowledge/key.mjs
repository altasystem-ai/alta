// The key the owner's server seals what the owner confirms with (alta-knowledge-0.1 §6). Made on the machine the first
// time it is needed, 32 random bytes, and kept where the owner's secrets are kept:
//
//   macOS     the login keychain, service `alta-knowledge`, account `seal` (written through `security -i` on its
//             standard input, never in an argv; read back with `security find-generic-password -w`)
//   elsewhere ~/.config/alta/knowledge.key, mode 600, in a folder of mode 700
//
// A test, a sandboxed server (ALTA_SANDBOX=1) and a home that is not the user's own (ALTA_USER_HOME) always use the
// file of that home: nothing touches the real keychain. The key never leaves this process: it is never logged, never
// written anywhere else, never sent to a page or to an agent. What a page sees is a state computed with it.

import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { HOME } from "../lib/paths.mjs";

export const KEYCHAIN = { service: "alta-knowledge", account: "seal" };
const SHAPE = /^[0-9a-f]{64}$/;
const cache = new Map();

/** The file that holds the key on a machine without a keychain (and in every test). */
export const keyFile = (home = HOME) => join(home, ".config/alta/knowledge.key");

/** Does this home keep its key in the owner's keychain? Only the user's own home on macOS, outside the sandbox. */
const useKeychain = home => process.platform === "darwin" && process.env.ALTA_SANDBOX !== "1" && !process.env.ALTA_USER_HOME && home === homedir();
const security = () => "/usr/bin/security";

/** `security` says 44 for an item that is not there: any other failure (a locked keychain, a refusal) says nothing of it. */
const NOT_THERE = 44;

/**
 * The key kept in the keychain, made when it is not there (`create`). Throws when the keychain does not answer, or
 * holds something else under that name: a new key in its place would undo every confirmation of the owner.
 */
export function fromKeychain(create, exec = execFileSync) {
  const read = () => {
    let v;
    try {
      v = String(exec(security(), ["find-generic-password", "-s", KEYCHAIN.service, "-a", KEYCHAIN.account, "-w"], { encoding: "utf8", timeout: 15000, stdio: ["ignore", "pipe", "ignore"] })).trim();
    } catch (e) {
      if (e?.status === NOT_THERE) return null;
      throw new Error("the keychain does not give the key of the confirmed texts: unlock it, then try again", { cause: e });
    }
    if (!SHAPE.test(v)) throw new Error(`the keychain item ${KEYCHAIN.service} is not the key of the confirmed texts`);
    return v;
  };
  const there = read();
  if (there || !create) return there;
  exec(security(), ["-i"], { input: `add-generic-password -s "${KEYCHAIN.service}" -a "${KEYCHAIN.account}" -w "${randomBytes(32).toString("hex")}"\n`, timeout: 15000, stdio: ["pipe", "ignore", "ignore"] });
  // Read back: `security -i` ends well even when the item was not kept, and another server may have made it first.
  const kept = read();
  if (!kept) throw new Error("the keychain did not keep the key of the confirmed texts");
  return kept;
}

function fromFile(home, create) {
  const f = keyFile(home);
  if (existsSync(f)) {
    const there = readFileSync(f, "utf8").trim();
    if (!SHAPE.test(there)) throw new Error(`${f} is not the key of the confirmed texts`);
    chmodSync(f, 0o600);
    return there;
  }
  if (!create) return null;
  const v = randomBytes(32).toString("hex");
  mkdirSync(dirname(f), { recursive: true, mode: 0o700 });
  const tmp = `${f}.${randomBytes(3).toString("hex")}`;
  writeFileSync(tmp, `${v}\n`, { mode: 0o600 });
  // Two servers making the key at once: the first one kept wins, both read it back.
  if (existsSync(f)) { try { const there = readFileSync(f, "utf8").trim(); if (SHAPE.test(there)) return there; } catch { /* unreadable: the key made here */ } }
  renameSync(tmp, f);
  return v;
}

/**
 * The seal key of this home, made when absent (`create`, default true). Null only when it is absent and not made.
 * Kept in memory for the life of the process.
 */
export function sealKey(home = HOME, { create = true } = {}) {
  if (cache.has(home)) return cache.get(home);
  const v = useKeychain(home) ? fromKeychain(create) : fromFile(home, create);
  if (v) cache.set(home, v);
  return v;
}

/** Forgets the keys kept in memory (a test that removes a home). */
export const forgetKeys = () => cache.clear();
