// The words a player must not read in a mode (ONBOARDING-V2 §3 and §8): shared by the static tests of the content and
// the e2e matrix, which reads what the guide really shows (outside "Details", where the technique lives).

export type Mode = "local" | "hosted-free" | "hosted-paid";

/** A hosted machine has no Mac to install on and no terminal: it never speaks of the player's machine. */
const HOSTED = [
  /\bMac\b/, /\bDMG\b/i, /\bTerminal\b/i, /\bcurl\b/, /\bbrew\b/,
  /ta machine|ton ordinateur|ton Mac\b|sur ton disque/i, /your machine|your computer|your Mac\b|on your disk/i,
];
/** The local game never speaks of the cloud, a trial or a plan. */
const LOCAL = [/\bcloud\b/i, /hébergé/i, /\bhosted\b/i, /\bessai\b/i, /\btrial\b/i, /\babonnement payant\b/i];
/** No figure with a unit in a line: durations and prices are config values, shown by the client (§3.4). */
export const NUMBERS = /\d+\s?(h|min|minutes?|heures?|hours?|jours?|days?|\$|€|USD|EUR)(?![a-zà-ÿ])|[$€]\s?\d/i;
/** The words of pressure the keep beat must not use (§3.5). */
export const PRESSURE = [
  /\bvite\b/i, /dépêche/i, /plus que\b/i, /dernière chance/i, /\bexpire/i, /\bperdre\b/i, /\bperdu/i, /\bmaintenant ou jamais/i,
  /\bhurry\b/i, /\bonly \w+ left\b/i, /last chance/i, /\bexpir/i, /\blose\b/i, /\blost\b/i, /now or never/i, /\bquick(ly)?\b/i,
];

export const forbiddenFor = (m: Mode) => (m === "local" ? LOCAL : HOSTED);

/** The forbidden hits of a text in a mode, with a little context; [] when it reads well. */
export function wordingHits(text: string, m: Mode): string[] {
  const out: string[] = [];
  for (const re of [...forbiddenFor(m), NUMBERS]) {
    const g = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
    for (const x of text.matchAll(g)) out.push(`${re}: …${text.slice(Math.max(0, x.index! - 30), x.index! + x[0].length + 30).replace(/\s+/g, " ")}…`);
  }
  return out;
}
