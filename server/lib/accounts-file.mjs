// The machine's accounts file (RFC 0039 §1, `alta.accounts/0.1`): ~/.config/alta/accounts.json, mode 600, the owner's
// order of each mind's accounts. No secret is in it. Read on each document; written by
// the executor account.order. A file that is not valid is read as none.

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { HOME } from "./paths.mjs";
import { core } from "./core.mjs";

const A = await core("system/accounts.ts");
export const accountsPath = () => join(HOME, ".config/alta/accounts.json");

/** The file, or undefined when it is missing or not valid. */
export function readAccountsFile() {
  try {
    const f = JSON.parse(readFileSync(accountsPath(), "utf8"));
    return A.accountsFileProblems(f).length ? undefined : f;
  } catch { return undefined; }
}
/** Writes one provider's order, the others kept. */
export function writeAccountsOrder(provider, order) {
  const next = A.withOrder(readAccountsFile(), provider, order);
  const p = accountsPath(), tmp = `${p}.tmp`;
  if (!existsSync(dirname(p))) mkdirSync(dirname(p), { recursive: true, mode: 0o700 });
  writeFileSync(tmp, JSON.stringify(next, null, 2) + "\n", { mode: 0o600 });
  renameSync(tmp, p);
  return next;
}
