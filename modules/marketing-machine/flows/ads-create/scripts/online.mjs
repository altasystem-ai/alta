// The ads this space already put online and that have not ended, read from the runs of this flow beside this one (what
// the steps create and activate wrote), never from an agent's word. The monthly budget holds all of them together.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, dirname, join } from "node:path";

/**
 * { most, still } in the account's smallest unit: the most these ads may spend in all, and the most they may still
 * spend until they end. An ad paused by hand at Meta counts until its end date.
 */
export function adsOnline(input, account, now = Date.now()) {
  const root = dirname(input.dir), total = { most: 0, still: 0 };
  const read = (...at) => { const p = join(root, ...at); try { return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : null; } catch { return null; } };
  for (const id of readdirSync(root)) {
    if (id === basename(input.dir)) continue;
    const run = read(id, "run.json");
    if (!run || run.flow?.id !== "ads-create" || (run.space ?? null) !== (input.space ?? null) || read(id, "flow", "flow.json")?.chart !== "marketing-machine") continue;
    const ad = read(id, "work", "created", "created.json");
    if (!read(id, "work", "online", "online.json")?.online || ad?.account !== account) continue;
    const left = Date.parse(ad.endTime) - now;
    if (!(left > 0)) continue;
    total.most += ad.maxTotal;
    total.still += Math.min(ad.maxTotal, ad.dailyBudget * Math.ceil(left / 864e5));
  }
  return total;
}
