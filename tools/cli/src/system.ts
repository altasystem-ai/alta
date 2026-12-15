// `alta system`: the machine's settings, through its server (docs/standards/alta-system-1.md §3d, RFC 0031 §6).
//
//   alta system bind <kind> <provider> [--yes] [--json]
//       the machine's default provider of a kind of account (mind, browser, embeddings, database, speech,
//       transcription): the plan first (POST /api/system/binding/plan: the agents that follow the default and change,
//       those that keep their own, what leaves the machine, the sign-in to come), then, with --yes, the agreement
//       (POST /api/system/binding, capability install): the default written and each agent that follows it changed,
//       a new revision each, said per agent.
//
// The server's token comes from the file the running server writes (or ALTA_TOKEN), never an argument.

import { server } from "./net";
import { why, type ChartIO } from "./release";

type Json = Record<string, any>;
export interface SystemOptions { json?: boolean; server?: string; yes?: boolean }

export const SYSTEM_USAGE = "usage: alta system bind <kind> <provider> [--yes] [--json]";
const WORD = /^[a-z][a-z0-9-]{0,31}$/;
const KEPT: Record<string, string> = {
  pinned: "its chart allows one provider", ask: "its chart asks each time", space: "its workspace has its own default",
  picked: "another provider was picked for it", unfit: "the new provider cannot serve it", refused: "its own change is refused now",
};

/** The lines of a plan. */
export function bindPlanLines(p: Json): string[] {
  const lines = [`${p.kind}: ${p.from ?? "no default yet"} → ${p.provider}`];
  if (p.refused) return [...lines, `  this machine cannot take it: ${p.refused.en}`];
  if (p.same) return [...lines, "  nothing changes: it is the default already"];
  const follow = (p.follow ?? []) as Json[];
  lines.push(follow.length ? `  ${follow.length} agent${follow.length === 1 ? "" : "s"} change with it:` : "  no agent changes with it");
  for (const f of follow) {
    const steps = ((f.plan?.steps ?? []) as Json[]).map(s => s.id);
    lines.push(`    ${f.instance} (${f.need}, from ${f.from}): ${f.inPlace ? "its install is not finished, its answer is rewritten" : `revision ${f.revision} → ${f.revision + 1}${steps.length ? `, then ${steps.join(", ")}` : ""}`}`);
  }
  for (const k of (p.kept ?? []) as Json[]) lines.push(`  ${k.instance} keeps ${k.provider}: ${KEPT[k.why] ?? k.why}`);
  const to = (p.services ?? []) as Json[], was = (p.was ?? []) as Json[];
  lines.push(to.length ? `  what they are asked goes to ${to.map(s => s.name).join(", ")}${was.length ? ` instead of ${was.map(s => s.name).join(", ")}` : ""}` : "  nothing leaves this machine through it");
  if ((p.signins ?? []).length) lines.push(`  to connect first: ${(p.signins as Json[]).map(s => s.why.en).join(" ")}`);
  return lines;
}

export async function systemCommand(words: string[], o: SystemOptions, io: ChartIO): Promise<number> {
  const usage = () => { io.err(SYSTEM_USAGE); return 2; };
  const [sub, kind, provider, ...rest] = words;
  if (sub !== "bind" || !kind || !provider || rest.length) return usage();
  if (!WORD.test(kind) || !WORD.test(provider)) { io.err(`${kind} ${provider}: a kind and a provider id, lower-case letters, digits and dashes`); return 2; }
  const s = server(o.server);
  if (typeof s === "string") { io.err(s); return 2; }
  try {
    const p = await s.post("/api/system/binding/plan", { kind, provider });
    if (p.status !== 200) { io.err(`${kind}: ${why(p.body)}`); return 1; }
    const plan = p.body as Json;
    if (!o.yes || plan.same || plan.refused) {
      io.out(o.json ? JSON.stringify(plan, null, 2) : [...bindPlanLines(plan), "", plan.same || plan.refused ? "Nothing changed." : "Nothing changed. Run it again with --yes to change it."].join("\n"));
      return plan.refused ? 1 : 0;
    }
    if (!o.json) io.out(bindPlanLines(plan).join("\n"));
    const revisions = Object.fromEntries(((plan.follow ?? []) as Json[]).map(f => [f.instance, f.revision]));
    const r = await s.post("/api/system/binding", { kind, provider, revisions });
    if (r.status !== 200) { io.err(`${kind}: ${why(r.body)}`); return 1; }
    const b = r.body as Json;
    if (o.json) io.out(JSON.stringify(b, null, 2));
    else io.out([`${kind}: the default is ${provider} now`,
      ...((b.changed ?? []) as Json[]).map(c => `  ${c.instance}: ${c.inPlace ? "its answer rewritten" : `revision ${c.revision}`}`),
      ...((b.failed ?? []) as Json[]).map(f => `  ${f.instance}: not changed (${f.reason}: ${f.error})`),
      ...((b.changed ?? []).length ? ["next: `alta status` shows the steps of the new revisions"] : [])].join("\n"));
    return (b.failed ?? []).length ? 1 : 0;
  } catch { io.err(`no server answers at ${s.base}: start it, or give --server`); return 2; }
}
