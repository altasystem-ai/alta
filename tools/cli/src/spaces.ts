// `alta space`: the spaces of this machine (RFC 0020 §3, docs/standards/alta-spaces-0.1.md), through its server. The
// server alone writes the spaces file; the list is read from the machine's document (GET /api/system, `spaces`), never
// from the file. The refusals are the server's (SpaceExists, SpacesFull, DefaultSpace, InstancesLeft, Stale, …).
//
//   alta space list [--json]                         each space: its id, its title, its state, its lead, what it misses
//   alta space add <id> --title "<title>"            a new space (capability install)
//   alta space rename <id> "<title>"                 its title only; an id never changes
//   alta space talk <id> <group> --title "<title>" --provider <id> --for lead|members|all
//                                                    a channel group of the space (RFC 0020 §8)
//   alta space channel <id> <provider> --uses talk,read [--layout per-person|per-agent]
//                                                    how the space uses a channel provider (RFC 0031 §3); `--uses ""`
//                                                    takes it out
//   alta space remove <id> [--yes]                   the plan (its charts to remove first, its folders to the archive),
//                                                    then, with --yes, the space's own steps
//
// The server's token comes from the file the running server writes (or ALTA_TOKEN), never an argument.

import { server } from "./net";
import { statusWord, why, type ChartIO } from "./release";

type Json = Record<string, any>;
const SPACE_ID = /^[a-z][a-z0-9-]{1,31}$/;

export interface SpaceOptions { json?: boolean; server?: string; title?: string; yes?: boolean; provider?: string; for?: string; uses?: string; layout?: string }

export const SPACE_USAGE = "usage: alta space list [--json] | add <id> --title \"<title>\" | rename <id> \"<title>\" | talk <id> <group> --title \"<title>\" --provider <id> --for lead|members|all | channel <id> <provider> --uses talk,read [--layout per-person|per-agent] | remove <id> [--yes]";

/** The lines of `alta space list`, from the machine's document's `spaces`. */
export function spaceLines(doc: Json): string[] {
  const spaces = (doc.spaces ?? []) as Json[];
  if (!spaces.length) return ["no space in the machine's document"];
  return spaces.map(s => {
    const lead = s.roles?.lead ? `; lead ${s.roles.lead.chart} (${s.roles.lead.agent})` : "";
    const missing = (s.missing ?? []).length ? `; missing ${(s.missing as Json[]).map(m => `${m.role} (${m.chart})`).join(", ")}` : "";
    const n = ((doc.releases ?? []) as Json[]).filter(r => r.space === s.id).length;
    return `${String(s.id).padEnd(20)} ${s.title}: ${n} chart${n === 1 ? "" : "s"}, ${statusWord("sync", String(s.sync ?? "unknown"))}, ${statusWord("health", String(s.health ?? "unknown"))}${lead}${missing}`;
  });
}

/** The lines of a space's removal plan. */
export function removePlanLines(plan: Json): string[] {
  const lines = [`remove the space ${plan.space?.title} (${plan.space?.id}):`];
  const inst = (plan.instances ?? []) as Json[];
  if (inst.length) lines.push("  first, each of its charts with its own plan (members first, the lead last):",
    ...inst.map(i => `    alta uninstall ${i.chart} --space ${plan.space?.id} --yes${i.lead ? "   (the lead)" : ""}${i.removing ? "   (being removed)" : ""}`));
  for (const st of (plan.steps ?? []) as Json[]) {
    if (st.do === "space.archive") lines.push(`  its folders to the archive (nothing is deleted): ${(st.folders as string[]).join(", ")} → ${st.to}`);
    else if (st.do === "space.leave") lines.push(`  then it leaves ${st.file}; its standing agreements end and its open decisions close`);
    else lines.push(`  ${st.do}`);
  }
  return lines;
}

export async function space(words: string[], o: SpaceOptions, io: ChartIO): Promise<number> {
  const usage = () => { io.err(SPACE_USAGE); return 2; };
  const [sub, id, ...rest] = words;
  if (sub === "list") { if (id !== undefined || o.title !== undefined || o.yes) return usage(); }
  else if (sub === "add") { if (!id || rest.length || o.title === undefined || o.yes) return usage(); }
  else if (sub === "rename") { if (!id || rest.length !== 1 || o.title !== undefined || o.yes) return usage(); }
  else if (sub === "remove") { if (!id || rest.length || o.title !== undefined) return usage(); }
  else if (sub === "talk") { if (!id || rest.length !== 1 || o.title === undefined || !o.provider || !o.for || o.yes) return usage(); }
  else if (sub === "channel") { if (!id || rest.length !== 1 || o.uses === undefined || o.title !== undefined || o.yes) return usage(); }
  else return usage();
  if (sub !== "talk" && (o.provider !== undefined || o.for !== undefined)) return usage();
  if (sub !== "channel" && (o.uses !== undefined || o.layout !== undefined)) return usage();
  if (id !== undefined && !SPACE_ID.test(id)) { io.err(`${id}: a space id is 2 to 32 lower-case letters, digits and dashes, starting with a letter`); return 2; }
  const s = server(o.server);
  if (typeof s === "string") { io.err(s); return 2; }
  const out = (b: Json, line: string) => io.out(o.json ? JSON.stringify(b, null, 2) : line);
  try {
    if (sub === "list") {
      const r = await s.get("/api/system");
      if (r.status !== 200) { io.err(`the machine's document could not be read: ${why(r.body)}`); return 1; }
      out({ spaces: r.body.spaces ?? [] }, spaceLines(r.body).join("\n"));
      return 0;
    }
    if (sub === "add") {
      const r = await s.post("/api/spaces", { id, title: o.title });
      if (r.status !== 201) { io.err(`${id}: ${why(r.body)}`); return 1; }
      out(r.body, `space ${r.body.space.id} added: ${r.body.space.title}\nnext: \`alta install <chart> --space ${r.body.space.id}\``);
      return 0;
    }
    if (sub === "talk") {
      const r = await s.post(`/api/spaces/${id}/talk`, { id: rest[0], title: o.title, provider: o.provider, for: o.for });
      if (r.status !== 201) { io.err(`${id}: ${why(r.body)}`); return 1; }
      const g = (r.body.space.talk as Json[]).at(-1)!;
      out(r.body, `space ${id}: group ${g.id} (${g.title}) on ${g.provider}, for ${g.for}\nan instance installed from now on goes to it; one installed before keeps its group`);
      return 0;
    }
    if (sub === "channel") {
      const uses = o.uses!.split(",").map(x => x.trim()).filter(Boolean);
      const r = await s.post(`/api/spaces/${id}/channels/${rest[0]}`, { uses, ...(o.layout !== undefined ? { layout: o.layout } : {}) });
      if (r.status !== 200) { io.err(`${id}: ${why(r.body)}`); return 1; }
      const c = (r.body.space.channels as Json[]).find(x => x.provider === rest[0]);
      out(r.body, c ? `space ${id}: ${c.provider} used to ${(c.uses as string[]).join(" and ")}${c.layout ? `, ${c.layout}` : ""}` : `space ${id}: ${rest[0]} is no longer used`);
      return 0;
    }
    if (sub === "rename") {
      const r = await s.post(`/api/spaces/${id}/title`, { title: rest[0] });
      if (r.status !== 200) { io.err(`${id}: ${why(r.body)}`); return 1; }
      out(r.body, `space ${id}: ${r.body.space.title}`);
      return 0;
    }
    const p = await s.post(`/api/spaces/${id}/remove/plan`, {});
    if (p.status !== 200) { io.err(`${id}: ${why(p.body)}`); return 1; }
    const plan = p.body.plan as Json;
    if (!o.yes) {
      out(p.body, [...removePlanLines(plan), "", (plan.instances ?? []).length ? "Nothing changed. Remove its charts first, then run it again with --yes." : "Nothing changed. Run it again with --yes to remove it."].join("\n"));
      return 0;
    }
    io.out(removePlanLines(plan).join("\n"));
    const r = await s.post(`/api/spaces/${id}/remove`, { digest: plan.digest });
    if (r.status !== 200) { io.err(`${id}: ${why(r.body)}`); return 1; }
    out(r.body, `space ${id} removed${(r.body.removed?.archived ?? []).length ? `: its folders are in ${(r.body.removed.archived as string[]).join(", ")}` : ""}`);
    return 0;
  } catch { io.err(`no server answers at ${s.base}: start it, or give --server`); return 2; }
}
