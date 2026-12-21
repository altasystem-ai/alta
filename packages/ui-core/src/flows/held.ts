// An account a chart needs that is already connected on the machine. It is never taken silently: its step shows whose
// it is, then the person keeps it or connects another one. A sign-in made here needs no such word. Pure: which steps
// name an account, and its name; <alta-setup> and <alta-step-chain> draw it, POST /api/system/signins/try reads it.
import { providerTitle } from "./accounts";
import { signinTool } from "../../../../core/runs/signin";
import type { Text } from "../model";
import type { QuestStepLike } from "./chain";

export interface HeldAccount {
  /** The proof that names it, as the server's try takes it. */
  proof: { type: string; [k: string]: unknown };
  /** What it is an account of ("Claude", "reMarkable", "Google", a site). */
  what: Text;
}

/** The account a sign-in step connects, read from its proof; undefined for any other step. */
export function heldAccount(step: Pick<QuestStepLike, "run" | "check">): HeldAccount | undefined {
  const c = step.check;
  if (!step.run || !c) return undefined;
  if (c.type === "signin") {
    const t = signinTool(c.tool ?? c.mind);
    return t?.kept ? { proof: { type: "signin", tool: t.id }, what: t.label } : undefined;
  }
  if (c.type === "account" && c.service === "google") return { proof: c, what: "Google" };
  // The channel itself, not the phone paired with it nor the group of a space.
  if (c.type === "channel" && step.run.do === "channel.connect") return { proof: { type: "channel", id: c.id }, what: providerTitle(String(c.id)) ?? String(c.id) };
  if (c.type === "browser" && step.run.do === "browser.signin") return { proof: c, what: String(c.site) };
  return undefined;
}
