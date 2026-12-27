// The proof of a sign-in played alone from System's lists (SigninDrawer): read from the machine's document.
import type { SystemSource } from "@altasystem/ui-core";

/** Where a sign-in is in the machine's document: its connection, and the sign-in of that connection. */
export interface SigninPlace { connection: string; signin?: string }

type Proof = "pass" | "fail" | "unverifiable";

/** The state of that sign-in in the machine's document now. */
async function stateNow(source: Pick<SystemSource, "system">, at: SigninPlace): Promise<Proof> {
  const doc = await source.system();
  const c = doc?.connections?.find(x => x.id === at.connection);
  if (!c) return "unverifiable";
  const s = at.signin ? c.signins?.find(x => x.id === at.signin) : undefined;
  const state = s ? s.state : c.status === "connected" ? "ok" : "missing";
  return state === "ok" || state === "expiring" ? "pass" : state === "unknown" ? "unverifiable" : "fail";
}

/**
 * The proof of a sign-in played alone, once its run ended well: that sign-in's state in the document. The server reads
 * the sign-in that just ran at once and writes the document with it, so a few reads are enough; only when they do not
 * say it holds is every sign-in of the machine read again (each one's own read-only check, RFC 0038 §3), which takes a
 * minute or more. A run with no quest has no step to prove, so without this the drawer would wait on "Checking…" for ever.
 */
export async function proveSignin(source: Pick<SystemSource, "system" | "checkSignins">, at: SigninPlace | undefined, wait = 1000): Promise<Proof> {
  if (!at || !source.checkSignins) return "unverifiable";
  for (let i = 0; i < 5; i++) {
    if (i) await new Promise(r => setTimeout(r, wait));
    if (await stateNow(source, at) === "pass") return "pass";
  }
  await source.checkSignins();
  return stateNow(source, at);
}
