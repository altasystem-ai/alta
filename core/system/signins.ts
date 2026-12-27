// The sign-ins of a machine's connections (RFC 0038 §3, docs/standards/alta-system-1.md §3b): for each connection of
// the document, the sign-ins that keep it, with their state, when they were done, until when a session is kept, and
// the step a page opens to sign in again. Pure: the server gives the releases, the readings of the sign-ins' proofs
// (server/system/signins.mjs) and the spaces' sites; a page reads the rows and never computes a state or a date.

import { PROVIDERS, provider, providerConnection, SIGNIN_BROWSER, type Direction, type Provider } from "../charts/needs";
import { instanceRef, type SystemConnection } from "./connections";
import { MACHINE_SCOPE } from "../spaces/spaces";
import { DEFAULT_SPACE } from "../spaces/space-id";

/** The space whose sites an instance's browser keeps: a chart of the machine scope signs in for `default`. */
export const sitesSpace = (scope: string) => (scope === MACHINE_SCOPE ? DEFAULT_SPACE : scope);

type Text = { en: string; fr: string };
const t = (en: string, fr: string): Text => ({ en, fr });

/** Where a sign-in stands (closed). */
export const SIGNIN_STATES = ["ok", "expiring", "expired", "missing", "unknown"] as const;
export type SigninState = (typeof SIGNIN_STATES)[number];
/** A session that ends within this many days is `expiring` (the runtime adapter's own value is tested equal). */
export const EXPIRING_DAYS = 7;
/** The most sign-ins one connection lists. */
export const MAX_SIGNINS = 16;
/** A sign-in's step: `signin-<id>`, as the install plan names it (core/charts/plan.ts). */
export const SIGNIN_STEP = /^signin-[a-z0-9][a-z0-9-]{0,63}$/;

export interface ConnectionSignin {
  /** The step of the instance's plan: `signin-need-claude`, `signin-google`, `signin-need-browser-site-1`. */
  id: string;
  title: Text;
  state: SigninState;
  /** When it was last done: its proof passing since then, or the site's record. */
  at?: string;
  /** Until when its session is kept, when its proof can tell (a site of the agent's browser). */
  expires?: string;
  /** When its proof was last read. */
  readAt?: string;
  /**
   * The sign-in's own action, played alone from the page (RFC 0038 §5): its executor and arguments, the same the
   * install's step runs, with a plan card the owner agrees to. Absent for a channel's (its own page signs it in).
   */
  renew?: SigninAction;
}

/** The executors a sign-in is played with (closed): an account's tool, a connector's access, a site in the agent's browser. */
export const SIGNIN_USES = ["signin.cli", "signin.refresh", "connector.connect", "browser.signin"] as const;
export interface SigninAction { use: (typeof SIGNIN_USES)[number]; args: Record<string, unknown> }

/** What the server read of a sign-in's proof (server/system/signins.mjs): its status, when, since when it is so. */
export interface SigninReading {
  status: "pass" | "fail" | "unverifiable"; readAt: string; since?: string; expires?: string;
  /** What the account allowed, when its proof says it (the check `account`). */
  grants?: Direction[];
}

/** A release, as the sign-ins read it. */
export interface SigninRelease {
  chart: string; space: string; project?: string;
  /** Its chart is a connector (`connects`): its own sign-ins are its connection's. */
  connector?: boolean;
  title?: Text;
  /** need id → provider id (its record's bindings). */
  bindings: Record<string, string>;
  /** need id → the channel group of its space it goes to (its record's `talk`, RFC 0020 §8). */
  talk?: Record<string, string>;
  /** Its chart's own sign-ins that hold (their `when`), in the chart's order. */
  signins: readonly { id: string; use: string; args: Record<string, unknown>; proof?: unknown }[];
  /** Each browser need's sites, in the need's order. */
  sites: readonly { need: string; sites: readonly string[] }[];
}

export interface SigninInput {
  releases: readonly SigninRelease[];
  /** Each space's sites signed in to (alta-spaces-0.1 §3). */
  spaces: readonly { id: string; sites?: readonly { host: string; at: string; expires?: string }[] }[];
  /** The readings, by `signinKey`. */
  readings: Readonly<Record<string, SigninReading>>;
  now: string;
}

/**
 * The sign-ins of a provider an instance keeps: its row's, but no DM pairing for a channel that goes to a group of the
 * space (the group's people are allowed by its group step, core/charts/plan.ts placeSignin).
 */
export function providerSignins(r: Pick<SigninRelease, "bindings" | "talk">, providerId: string): Provider["signins"] {
  const p = provider(providerId);
  if (!p) return [];
  const grouped = Object.entries(r.bindings).some(([need, pid]) => pid === providerId && !!r.talk?.[need]);
  return p.signins.filter(s => !(grouped && s.use === "channel.pair-approve"));
}

/** The key a reading of one instance's sign-in is kept under. */
export const signinKey = (r: { chart: string; space: string; project?: string }, step: string) => `${instanceRef(r)}#${step}`;
/** The key a reading of an account's sign-in, or of the sign-in that connects a channel, is kept under: one per machine, whatever uses it (RFC 0038 §5). */
export const accountSigninKey = (providerId: string, step: string) => `provider/${providerId}#${step}`;

/** The sign-ins with a proof of the accounts and parts of the machine of the table: read for each, used or not. */
export function accountSignins(carries?: (p: Provider) => boolean): { provider: string; step: string; proof: unknown }[] {
  return PROVIDERS.filter(p => providerConnection(p.id) !== "channel" && (!carries || carries(p)))
    .flatMap(p => p.signins.filter(s => s.proof).map(s => ({ provider: p.id, step: `signin-${s.id}`, proof: s.proof })));
}
/**
 * The channels of the table and their sign-ins with a proof (the one that connects it, then the pairing): what the
 * server reads for every channel this machine can take, used or not, under the same key as an account's. A channel is
 * connected once all of them pass (RFC 0041 §6: someone paired, not only a bot that answers).
 */
export function channelSignins(carries?: (p: Provider) => boolean): { provider: string; step: string; proof: unknown }[] {
  return PROVIDERS.filter(p => providerConnection(p.id) === "channel" && p.signins[0]?.proof && (!carries || carries(p)))
    .flatMap(p => p.signins.filter(s => s.proof).map(s => ({ provider: p.id, step: `signin-${s.id}`, proof: s.proof })));
}
/** Does the machine hold this channel's account, as last read (the sign-in that connects it passes)? (Not read: no.) */
export function channelHeld(providerId: string, readings: Readonly<Record<string, SigninReading>>): boolean {
  const p = provider(providerId);
  const s = p && providerConnection(p.id) === "channel" && p.signins[0]?.proof ? p.signins[0] : undefined;
  return !!s && readings[accountSigninKey(providerId, `signin-${s.id}`)]?.status === "pass";
}
/** Does this channel's bot answer while its pairing, as last read, is still to do? (A pairing not read: no.) */
export function channelToPair(providerId: string, readings: Readonly<Record<string, SigninReading>>): boolean {
  const pair = provider(providerId)?.signins.find(s => s.use === "channel.pair-approve" && s.proof);
  return !!pair && channelHeld(providerId, readings) && readings[accountSigninKey(providerId, `signin-${pair.id}`)]?.status === "fail";
}
/** Is every sign-in of this account in place, as last read? (None read: no.) */
export function accountSignedIn(providerId: string, readings: Readonly<Record<string, SigninReading>>): boolean {
  const p = provider(providerId);
  const ss = p?.signins.filter(s => s.proof) ?? [];
  return ss.length > 0 && ss.every(s => readings[accountSigninKey(providerId, `signin-${s.id}`)]?.status === "pass");
}
const actionOf = (use: string, args: Record<string, unknown>): SigninAction | undefined =>
  (SIGNIN_USES as readonly string[]).includes(use) ? { use: use as SigninAction["use"], args: { ...args } } : undefined;

const DAY = 86400000;
/**
 * A sign-in's state: its proof's reading first (passing: `ok`, or `expiring`/`expired` by its session's end; failing:
 * `expired` once it was done, else `missing`), then what is known without a reading (a session's end, a record).
 */
export function signinState({ reading, done, expires, now }: { reading?: SigninReading; done: boolean; expires?: string; now: string }): SigninState {
  const byEnd = (e: string): SigninState => {
    const left = Date.parse(e) - Date.parse(now);
    return Number.isNaN(left) ? "unknown" : left <= 0 ? "expired" : left <= EXPIRING_DAYS * DAY ? "expiring" : "ok";
  };
  if (reading?.status === "pass") return expires ? byEnd(expires) : "ok";
  if (reading?.status === "fail") return done ? "expired" : "missing";
  if (expires) return byEnd(expires);
  return done ? "unknown" : "missing";
}

const SERVICES: Readonly<Record<string, Text>> = {
  "search-console": t("Search Console", "Search Console"),
  "search-console-analytics": t("Search Console and Analytics", "Search Console et Analytics"),
  send: t("sending mail", "envoi de mails"),
};
const label = (p: Provider) => p.label as Text;
/** The words of a chart's own sign-in under its connection: the services a connector's sign-in adds, else the connection's title. */
function signinWords(s: { id: string; use: string; args: Record<string, unknown> }, title: Text): Text {
  if (s.use === "connector.connect" && typeof s.args.services === "string" && SERVICES[s.args.services]) {
    const w = SERVICES[s.args.services];
    return t(`${title.en}: ${w.en}`, `${title.fr} : ${w.fr}`);
  }
  return title;
}

/**
 * The connections with their sign-ins (RFC 0038 §3): a provider's connection lists its row's sign-ins, through the
 * first instance bound to it; a connector chart's, its own sign-ins and the `connector.connect` sign-ins of the other
 * installed charts that name it; a space's sites, one per site its instances ask for or its record keeps. A row with
 * none keeps no `signins`. A connected channel whose first sign-in was read and never done has the health `missing` and the
 * reason `SigninMissing`. A connector whose own sign-in is proven by an `account` check is used for what that account
 * allowed (`uses`), never for all its chart could do.
 */
export function withSignins(rows: readonly SystemConnection[], input: SigninInput): (SystemConnection & { signins?: ConnectionSignin[] })[] {
  const byRef = [...input.releases].sort((a, b) => (instanceRef(a) < instanceRef(b) ? -1 : 1));
  const one = (r: SigninRelease | string, step: string, title: Text, renew: SigninAction | undefined, extra: { expires?: string; at?: string } = {}): ConnectionSignin => {
    const reading = input.readings[typeof r === "string" ? accountSigninKey(r, step) : signinKey(r, step)];
    const expires = reading?.expires ?? extra.expires;
    const at = reading?.status === "pass" ? reading.since ?? extra.at : extra.at;
    return {
      id: step, title, state: signinState({ reading, done: !!at || reading?.status === "pass", expires, now: input.now }),
      ...(at ? { at } : {}), ...(expires ? { expires } : {}), ...(reading ? { readAt: reading.readAt } : {}),
      ...(renew ? { renew } : {}),
    };
  };
  return rows.map(row => {
    const out: ConnectionSignin[] = [];
    let uses: Direction[] | undefined;
    if (row.provider && row.kind !== "channel") {
      // An account's sign-ins (a part of the machine's too: the password of a Postgres) are the machine's, connected
      // or not: read once, played alone (RFC 0038 §5).
      const p = provider(row.provider);
      if (p) p.signins.forEach((s, i) => out.push(one(p.id, `signin-${s.id}`, i === 0 ? label(p) : (s.why as Text), actionOf(s.use, s.args))));
    } else if (row.provider && row.status === "connected") {
      // A channel's: through the first instance bound to it; its own page signs it in again.
      const p = provider(row.provider);
      const first = byRef.find(r => Object.values(r.bindings).includes(row.provider!));
      if (p && first) providerSignins(first, p.id).forEach((s, i) => out.push(one(first, `signin-${s.id}`, i === 0 ? label(p) : (s.why as Text), undefined)));
    } else if (row.chart && row.status === "connected") {
      const own = byRef.find(r => r.chart === row.chart && (row.space ? r.space === row.space : true) && r.connector);
      if (own) for (const s of own.signins) out.push(one(own, `signin-${s.id}`, signinWords(s, row.title), actionOf(s.use, s.args)));
      const accounts = (own?.signins ?? []).filter(s => (s.proof as { type?: unknown } | undefined)?.type === "account");
      if (accounts.length) {
        const granted = accounts.flatMap(s => { const x = input.readings[signinKey(own!, `signin-${s.id}`)]; return x?.status === "pass" ? x.grants ?? [] : []; });
        uses = row.directions.can.filter(d => granted.includes(d));
      }
      for (const r of byRef) {
        if (r === own || r.connector) continue;
        for (const s of r.signins) if (s.use === "connector.connect" && s.args.id === row.chart) out.push(one(r, `signin-${s.id}`, signinWords(s, row.title), actionOf(s.use, s.args)));
      }
    } else if (row.id.startsWith("sites/")) {
      const space = row.id.slice(6);
      const rec = input.spaces.find(s => s.id === space)?.sites ?? [];
      const seen = new Set<string>();
      for (const r of byRef.filter(x => sitesSpace(x.space) === space)) {
        for (const n of r.sites) {
          if (r.bindings[n.need] !== SIGNIN_BROWSER) continue;
          n.sites.forEach((host, i) => {
            if (seen.has(host)) return;
            seen.add(host);
            const kept = rec.find(x => x.host === host);
            const renew = actionOf("browser.signin", { site: host, ...(space !== DEFAULT_SPACE ? { space } : {}) });
            out.push(one(r, `signin-need-${n.need}-site-${i + 1}`, t(host, host), renew, kept ? { at: kept.at, ...(kept.expires ? { expires: kept.expires } : {}) } : {}));
          });
        }
      }
    }
    // One sign-in once: the same step with the same action asked by several instances (a chart in two spaces).
    const seen = new Set<string>();
    const once = out.filter(x => { const k = `${x.id}|${JSON.stringify(x.renew ?? null)}`; if (seen.has(k)) return false; seen.add(k); return true; });
    if (!once.length) return { ...row };
    // A channel chosen whose first sign-in was read and never done is not there yet: `missing` with `SigninMissing`,
    // whatever its proofs last said (a proof that fails reads as "was working": it never was).
    const never = row.kind === "channel" && row.status === "connected" && once[0].state === "missing" && !!once[0].readAt;
    return { ...row, ...(uses ? { directions: { ...row.directions, uses } } : {}), ...(never ? { health: "missing" as const, reason: "SigninMissing" } : {}), signins: once.slice(0, MAX_SIGNINS) };
  });
}

/** The problems of a connection's `signins` (rule `system.connection`). */
export function signinsProblems(list: unknown, at: string): { field: string; msg: string }[] {
  const out: { field: string; msg: string }[] = [];
  const say = (field: string, msg: string) => out.push({ field, msg });
  const isDate = (x: unknown) => typeof x === "string" && /^\d{4}-\d{2}-\d{2}T/.test(x) && !Number.isNaN(Date.parse(x));
  const isText = (x: unknown) => !!x && typeof x === "object" && typeof (x as Text).en === "string" && !!(x as Text).en.trim() && typeof (x as Text).fr === "string" && !!(x as Text).fr.trim();
  if (!Array.isArray(list) || !list.length || list.length > MAX_SIGNINS) { say(at, `a list of 1 to ${MAX_SIGNINS} sign-ins`); return out; }
  const ids = new Set<string>();
  list.forEach((s, i) => {
    const sat = `${at}[${i}]`;
    if (!s || typeof s !== "object" || Array.isArray(s)) { say(sat, "{ id, title, state, at?, expires?, readAt?, renew? }"); return; }
    const o = s as Record<string, unknown>;
    for (const k of Object.keys(o)) if (!["id", "title", "state", "at", "expires", "readAt", "renew"].includes(k)) say(`${sat}.${k}`, "unknown key");
    const key = `${String(o.id)}@${JSON.stringify(o.renew ?? null)}`;
    if (typeof o.id !== "string" || !SIGNIN_STEP.test(o.id)) say(`${sat}.id`, "the sign-in's step: signin-<id>");
    else if (ids.has(key)) say(`${sat}.id`, `${o.id} is listed twice`);
    else ids.add(key);
    if (!isText(o.title)) say(`${sat}.title`, "words in English and French ({ en, fr })");
    if (!(SIGNIN_STATES as readonly unknown[]).includes(o.state)) say(`${sat}.state`, SIGNIN_STATES.join(", "));
    for (const k of ["at", "expires", "readAt"] as const) if (o[k] !== undefined && !isDate(o[k])) say(`${sat}.${k}`, "an ISO date");
    if (o.renew !== undefined) {
      const r = o.renew as Record<string, unknown>;
      if (!r || typeof r !== "object" || Array.isArray(r) || Object.keys(r).some(k => k !== "use" && k !== "args")
        || !(SIGNIN_USES as readonly unknown[]).includes(r.use) || !r.args || typeof r.args !== "object" || Array.isArray(r.args)) {
        say(`${sat}.renew`, `{ use, args }: the sign-in's action (${SIGNIN_USES.join(", ")})`);
      }
    }
  });
  return out;
}
