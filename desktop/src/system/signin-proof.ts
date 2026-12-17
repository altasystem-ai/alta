// The proof of a sign-in played alone from System's lists (SigninDrawer): read from the machine's document.
import type { SystemSource } from "@altasystem/ui-core";

/** Where a sign-in is in the machine's document: its connection, and the sign-in of that connection. */
export interface SigninPlace { connection: string; signin?: string }

type Proof = "pass" | "fail" | "unverifiable";

/**
 * The proof of a sign-in played alone, once its run ended well: the machine's sign-ins read again (each one's own
 * read-only check, RFC 0038 §3), then that sign-in's state in the document. A run with no quest has no step to prove,
 * so without this the drawer would wait on "Checking…" for ever.
 */
export async function proveSignin(source: Pick<SystemSource, "system" | "checkSignins">, at: SigninPlace | undefined): Promise<Proof> {
  if (!at || !source.checkSignins) return "unverifiable";
  await source.checkSignins();
  const doc = await source.system();
  const c = doc?.connections?.find(x => x.id === at.connection);
  if (!c) return "unverifiable";
  const s = at.signin ? c.signins?.find(x => x.id === at.signin) : undefined;
  const state = s ? s.state : c.status === "connected" ? "ok" : "missing";
  return state === "ok" || state === "expiring" ? "pass" : state === "unknown" ? "unverifiable" : "fail";
}

