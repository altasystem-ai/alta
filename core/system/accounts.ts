// The accounts of a provider (RFC 0039 §1, alta-system-1 §3b): several logins of one provider, used in their order. The
// runtime keeps the logins and switches to the next one at a limit; the owner keeps the
// order, in the machine's accounts file (`alta.accounts/0.1`). Pure: the shapes, the
// closed lists, the rows the server builds from the runtime's answer and that file (`accountsOf`), and the problems of
// both (`accountsProblems`, `accountsFileProblems`). A page reads these rows; it never computes a state.

/** Where an account stands: the one in use, ready to take over, at a limit until it resets, or signed out. */
export const ACCOUNT_STATES = ["in-use", "ready", "limited", "signed-out"] as const;
export type AccountState = (typeof ACCOUNT_STATES)[number];
/** The windows a provider reports a usage for. */
export const USAGE_WINDOWS = ["5h", "day", "week", "month"] as const;
export type UsageWindow = (typeof USAGE_WINDOWS)[number];
/** The most accounts a provider lists. */
export const MAX_ACCOUNTS = 8;
/** An account's id: the runtime's own login (`anthropic:default`, `openai:someone@example.com`). */
export const ACCOUNT_ID = /^[a-z][a-z0-9-]{0,31}:[A-Za-z0-9@._+-]{1,80}$/;
export const WHO_MAX = 80;
export const ACCOUNTS_SCHEMA = "alta.accounts/0.1";

export interface AccountUsage { window: UsageWindow; used: number; resets?: string }
export interface Account {
  id: string;
  /** The account as its provider names it: an address, "Key ••••7Q2". Never a token, never a whole key. */
  who: string;
  /** As the provider reports it ("Max", "Pro", "API key"). */
  plan?: string;
  state: AccountState;
  /** Limited only: when its limit resets, when the runtime says it. */
  until?: string;
  /** Shown only, where the provider reports it; never decides a switch. */
  usage?: AccountUsage[];
}

/** One login as the runtime reports it (the adapter's answer to `accounts`): no secret, ever. */
export interface RuntimeAccount {
  id: string;
  who?: string;
  plan?: string;
  /** Until when the runtime will not use it (a cooldown, a block, a limit), when it says so. */
  limitedUntil?: string;
  /** Its sign-in has ended (an expired token the runtime cannot renew). */
  signedOut?: boolean;
  usage?: AccountUsage[];
}

/** The machine's accounts file: the owner's order of each provider's accounts. */
export interface AccountsFile { schema: typeof ACCOUNTS_SCHEMA; providers: Record<string, { order: string[] }> }

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const isDate = (x: unknown) => typeof x === "string" && /^\d{4}-\d{2}-\d{2}T/.test(x) && !Number.isNaN(Date.parse(x));
/** An address, as a provider names an account with it: the part before the @ may be as long as a key. */
const ADDRESS = /^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;
const LONG = /\b(?=[A-Za-z0-9_-]*\d)(?=[A-Za-z0-9_-]*[A-Za-z])[A-Za-z0-9_-]{20,}\b/;
/** Words that would carry a secret: a long run of letters and digits, but in an address. */
const secretish = (who: string) => !ADDRESS.test(who.trim()) && LONG.test(who);
/** The account's name: the runtime's, else the one in its id; one that looks like a key is masked but for its end. */
function whoOf(l: RuntimeAccount): string {
  const id = l.id.slice(l.id.indexOf(":") + 1), who = typeof l.who === "string" ? l.who.replace(/\s+/g, " ").trim() : "";
  if (who && !secretish(who)) return who.slice(0, WHO_MAX);
  return secretish(id) ? `••••${id.slice(-3)}` : id;
}

/**
 * A provider's accounts (RFC 0039 §1), from the runtime's logins and the owner's file, at `now`:
 * - in the owner's order; the logins it does not name after, in the runtime's order; an id of the file the runtime no
 *   longer has is dropped;
 * - `signed-out` when its sign-in has ended; `limited` (with `until`) while the runtime will not use it; the first of
 *   the others is `in-use`, the rest `ready` (the runtime goes back to the first as soon as its limit resets);
 * - at most MAX_ACCOUNTS.
 */
export function accountsOf(logins: readonly RuntimeAccount[] | undefined, file: AccountsFile | undefined, provider: string, now: string): Account[] {
  const list = (logins ?? []).filter(l => typeof l?.id === "string" && ACCOUNT_ID.test(l.id));
  const order = file?.providers?.[provider]?.order ?? [];
  const rank = (id: string) => { const i = order.indexOf(id); return i < 0 ? order.length + list.findIndex(l => l.id === id) : i; };
  const sorted = [...list].sort((a, b) => rank(a.id) - rank(b.id)).slice(0, MAX_ACCOUNTS);
  const t = Date.parse(now);
  let inUse = false;
  return sorted.map(l => {
    const base = { id: l.id, who: whoOf(l), ...(typeof l.plan === "string" && l.plan.trim() ? { plan: l.plan.trim().slice(0, 40) } : {}),
      ...(Array.isArray(l.usage) && l.usage.length ? { usage: l.usage.filter(u => (USAGE_WINDOWS as readonly string[]).includes(u.window) && u.used >= 0 && u.used <= 1) } : {}) };
    if (l.signedOut) return { ...base, state: "signed-out" as const };
    if (isDate(l.limitedUntil) && Date.parse(l.limitedUntil!) > t) return { ...base, state: "limited" as const, until: l.limitedUntil };
    if (!inUse) { inUse = true; return { ...base, state: "in-use" as const }; }
    return { ...base, state: "ready" as const };
  }).map(a => (a.usage && !a.usage.length ? (({ usage: _u, ...rest }) => rest)(a) : a));
}

export interface AccountProblem { rule: "system.account" | "system.key" | "system.status"; field: string; msg: string }
const ACCOUNT_KEYS = ["id", "who", "plan", "state", "until", "usage"] as const;

/** The problems of a connection's `accounts` (rule `system.account`). */
export function accountsProblems(accounts: unknown, at: string): AccountProblem[] {
  const out: AccountProblem[] = [];
  const say = (rule: AccountProblem["rule"], field: string, msg: string) => out.push({ rule, field, msg });
  if (accounts !== undefined) {
    if (!Array.isArray(accounts) || accounts.length > MAX_ACCOUNTS) say("system.account", `${at}.accounts`, `0 to ${MAX_ACCOUNTS} accounts, in their order of use (none: the runtime keeps this AI's logins and holds none yet)`);
    else {
      const ids = new Set<string>();
      let inUse = 0;
      accounts.forEach((a, i) => {
        const f = `${at}.accounts[${i}]`;
        if (!isObj(a)) { say("system.account", f, "{ id, who, plan?, state, until?, usage? }"); return; }
        for (const k of Object.keys(a)) if (!(ACCOUNT_KEYS as readonly string[]).includes(k)) say("system.key", `${f}.${k}`, "unknown key");
        if (typeof a.id !== "string" || !ACCOUNT_ID.test(a.id)) say("system.account", `${f}.id`, "the runtime's login: <provider>:<name>");
        else if (ids.has(a.id)) say("system.account", `${f}.id`, `${a.id} is listed twice`);
        else ids.add(a.id);
        if (typeof a.who !== "string" || !a.who.trim() || a.who.length > WHO_MAX || /[\r\n]/.test(a.who)) say("system.account", `${f}.who`, `the account as its provider names it, ${WHO_MAX} characters at most`);
        else if (secretish(a.who)) say("system.account", `${f}.who`, "never a token or a whole key");
        if (a.plan !== undefined && (typeof a.plan !== "string" || !a.plan.trim() || a.plan.length > 40)) say("system.account", `${f}.plan`, "a few words, 40 characters at most");
        if (!(ACCOUNT_STATES as readonly unknown[]).includes(a.state)) say("system.status", `${f}.state`, ACCOUNT_STATES.join(", "));
        if (a.state === "in-use") inUse++;
        if (a.until !== undefined && (a.state !== "limited" || !isDate(a.until))) say("system.account", `${f}.until`, "a limited account only: when its limit resets, an ISO date");
        if (a.usage !== undefined) {
          if (!Array.isArray(a.usage) || !a.usage.length) say("system.account", `${f}.usage`, "the windows the provider reports, or left out");
          else a.usage.forEach((u, j) => {
            if (!isObj(u) || !(USAGE_WINDOWS as readonly unknown[]).includes(u.window) || typeof u.used !== "number" || u.used < 0 || u.used > 1 || (u.resets !== undefined && !isDate(u.resets)))
              say("system.account", `${f}.usage[${j}]`, `{ window: ${USAGE_WINDOWS.join(" | ")}, used: 0..1, resets? }`);
          });
        }
      });
      if (inUse > 1) say("system.account", `${at}.accounts`, "one account is in use at a time");
    }
  }
  return out;
}

/** The problems of the machine's accounts file (rule `accounts.file`). */
export function accountsFileProblems(f: unknown): { field: string; msg: string }[] {
  const out: { field: string; msg: string }[] = [];
  if (!isObj(f)) return [{ field: "", msg: `{ schema: "${ACCOUNTS_SCHEMA}", providers: { … } }` }];
  for (const k of Object.keys(f)) if (k !== "schema" && k !== "providers") out.push({ field: k, msg: "unknown key" });
  if (f.schema !== ACCOUNTS_SCHEMA) out.push({ field: "schema", msg: ACCOUNTS_SCHEMA });
  if (!isObj(f.providers)) { out.push({ field: "providers", msg: "{ <provider id>: { order } }" }); return out; }
  for (const [p, v] of Object.entries(f.providers)) {
    const at = `providers.${p}`;
    if (!/^[a-z][a-z0-9-]{0,31}$/.test(p)) out.push({ field: at, msg: "a provider id" });
    if (!isObj(v)) { out.push({ field: at, msg: "{ order }" }); continue; }
    for (const k of Object.keys(v)) if (k !== "order") out.push({ field: `${at}.${k}`, msg: "unknown key" });
    if ((!Array.isArray(v.order) || v.order.length > MAX_ACCOUNTS || v.order.some(x => typeof x !== "string" || !ACCOUNT_ID.test(x)) || new Set(v.order).size !== v.order.length))
      out.push({ field: `${at}.order`, msg: `the accounts' ids, each once, ${MAX_ACCOUNTS} at most` });
  }
  return out;
}

/** The file with one provider's order changed: a new object, the others kept. */
export function withOrder(file: AccountsFile | undefined, provider: string, order: string[]): AccountsFile {
  return { schema: ACCOUNTS_SCHEMA, providers: { ...(file?.providers ?? {}), [provider]: { order } } };
}
