// What a machine knows of its owner's voice (RFC 0082, alta-system-1 §3f): the counts the module owner-voice keeps beside
// the voiceprint, as the machine's document shows them. Pure. Never the voiceprint itself.

export const OWNER_VOICE_STATES = ["absent", "none", "learning", "ready"] as const;
export interface SystemOwnerVoice {
  state: (typeof OWNER_VOICE_STATES)[number];
  /** Takes of the microphone, seconds of speech, recordings of a connected account: what the voiceprint is made from. */
  takes: number;
  seconds: number;
  recordings: number;
  /** When something was last learnt. */
  at?: string;
}

const isDate = (x: unknown): x is string => typeof x === "string" && /^\d{4}-\d{2}-\d{2}T/.test(x) && !Number.isNaN(Date.parse(x));
const count = (x: unknown): number => (typeof x === "number" && Number.isFinite(x) && x >= 0 ? x : 0);

/** The document's block, from whether the module is there and what it keeps (`undefined`: nothing learnt yet, or unreadable). */
export function ownerVoiceRow({ installed, kept }: { installed: boolean; kept?: unknown }): SystemOwnerVoice {
  const k = (kept !== null && typeof kept === "object" ? kept : {}) as Record<string, unknown>;
  const none = { takes: 0, seconds: 0, recordings: 0 };
  if (!installed) return { state: "absent", ...none };
  if ((k.state !== "learning" && k.state !== "ready") || !isDate(k.at)) return { state: "none", ...none };
  return { state: k.state, takes: Math.floor(count(k.takes)), seconds: count(k.seconds), recordings: Math.floor(count(k.recordings)), at: k.at };
}

export function ownerVoiceProblems(x: unknown): { rule: "system.owner-voice" | "system.key"; field: string; msg: string }[] {
  if (x === undefined) return [];
  const out: { rule: "system.owner-voice" | "system.key"; field: string; msg: string }[] = [];
  const say = (field: string, msg: string) => out.push({ rule: "system.owner-voice", field, msg });
  if (x === null || typeof x !== "object" || Array.isArray(x)) { say("ownerVoice", "an object"); return out; }
  const v = x as Record<string, unknown>;
  for (const k of Object.keys(v)) if (!["state", "takes", "seconds", "recordings", "at"].includes(k)) out.push({ rule: "system.key", field: `ownerVoice.${k}`, msg: "not a key of ownerVoice" });
  if (!(OWNER_VOICE_STATES as readonly unknown[]).includes(v.state)) say("ownerVoice.state", OWNER_VOICE_STATES.join(", "));
  for (const k of ["takes", "recordings"]) if (!Number.isInteger(v[k]) || (v[k] as number) < 0) say(`ownerVoice.${k}`, "a whole number from 0");
  if (typeof v.seconds !== "number" || !Number.isFinite(v.seconds) || v.seconds < 0) say("ownerVoice.seconds", "a number from 0");
  const learnt = v.state === "learning" || v.state === "ready";
  if (learnt ? !isDate(v.at) : v.at !== undefined) say("ownerVoice.at", learnt ? "an ISO date and time" : "only once something was learnt");
  return out;
}
