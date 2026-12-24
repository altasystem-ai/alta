// The machine's default provider of a kind of account, changed by the owner (RFC 0031 §6, docs/standards/alta-system-1.md
// §3d; routes in server/routes/system.mjs, `alta system bind`). The default is the owner's answer (the engine's answers
// file, the key `ownerAnswer` names) and, when the default space keeps one of the kind, that space's binding too; each
// instance whose need follows the default gets a new revision with the new provider, through the same plan and the
// same agreement as a per-chart change (`changePlan`, `change`; before Ready, the need step's answer: `answer`).
//
//   bindingPlan({ kind, provider }, host)    read only: what changing the default does, per instance
//   bind({ kind, provider, revisions }, host) writes the default, then changes each instance that follows it; a
//                                            failure on one leaves the others done, said per instance
//
// Nothing here runs a program: the new revisions' steps are played as any revision's (the sign-in of a provider not
// connected yet is a step of their install quests).

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { runCheck } from "../checks/index.mjs";
import { DEMO } from "../lib/args.mjs";
import { answersPath, ownerSetup } from "../lib/charts.mjs";
import { ROOT } from "../lib/paths.mjs";
import { core } from "../lib/core.mjs";
import { answer, change, changePlan, warmReady, writeDefault } from "../lib/releases.mjs";
import { projectScope } from "../spaces/paths.mjs";
import { spacesOfDocument } from "../spaces/store.mjs";
import { installedReleases } from "./document.mjs";
import { storedReadings } from "./signins.mjs";

const N = await core("charts/needs.ts");
const DF = await core("system/defaults.ts");
const S = await core("system/document.ts");
const SI = await core("system/signins.ts");
const G = await core("runs/signin.ts");
/** The demo machine's document (content/demo/system.demo.json). */
const DEMO_SYSTEM_FILE = join(ROOT, "content/demo/system.demo.json");

const err = (status, error, extra = {}) => Object.assign(new Error(error), { status, body: { error, ...extra } });
const readJson = f => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };

/** An instance reference (`<space or machine>/<chart>[@<project>]`) → its chart, space, project and scope word. */
export function instanceOf(ref) {
  const [space, rest = ""] = String(ref).split("/");
  const [chart, project] = rest.split("@");
  return { chart, space, ...(project ? { project } : {}), scope: project ? projectScope(space, project) : space };
}

/** The kind and provider asked, checked: a kind of account, a provider of that kind. */
function asked({ kind, provider }) {
  const k = String(kind ?? ""), p = String(provider ?? "");
  if (!DF.DEFAULT_KINDS.includes(k)) throw err(400, `kind: one of ${DF.DEFAULT_KINDS.join(", ")}`, { reason: "Kind" });
  const row = N.provider(p);
  if (!row || row.kind !== k) throw err(400, `${p || "provider"}: a provider of ${k} (${N.providersOf(k).map(x => x.id).join(", ")})`, { reason: "Provider" });
  return { kind: k, provider: p, row };
}

/** The machine's defaults now, from the release records, the answers file and the spaces file (never the document's copy). */
function liveDefaults() {
  const spaces = spacesOfDocument();
  const owner = N.ownerFromAnswers(readJson(answersPath()));
  const releases = installedReleases(spaces).filter(r => r.record).map(({ record, raw, chart }) => {
    const project = typeof record.project === "string" ? record.project : undefined;
    const c = raw ?? chart ?? {};
    const bindings = Object.fromEntries(Object.entries(record.bindings ?? {}).filter(([, v]) => typeof v === "string" && N.provider(v)));
    return { chart: record.chart, space: project ? record.space : S.releaseScope(c, record), ...(project ? { project } : {}), ...(c.kind === "system" ? { system: true } : {}), bindings, needs: N.needsOf(c) };
  });
  return { owner, rows: DF.defaultRows({ owner, spaces, releases }) };
}

/** The words of what leaves the machine through a provider (its online service), or none for a local one. */
const servicesOf = (p, kind) => (p.local || !p.service ? [] : [{ name: p.service.name, hosts: [...p.service.hosts], account: p.service.account, data: [N.NEED_DATA[kind]] }]);

/**
 * Is a key of this provider kept on the machine already (one turned off keeps it)? Read when all it signs in with is a
 * key, by the status command of its tool: its exit code only, no network.
 */
async function keyKept(p) {
  if (!p.signins.length || !p.signins.every(s => s.use === "signin.cli" && s.args.flow === "secret" && G.signinTool(s.args.tool)?.status.read === "exit-0")) return false;
  const read = await Promise.all(p.signins.map(s => runCheck(s.proof, {}).catch(() => null)));
  return read.every(r => r?.status === "pass");
}

/** The plan of a demo machine: its document's defaults, nothing of this machine read, no instance's own plan. */
function demoPlan(kind) {
  const doc = readJson(DEMO_SYSTEM_FILE);
  const rows = doc?.defaults ?? [], row = rows.find(d => d.kind === kind) ?? { kind, follow: [], own: [] };
  const connected = (doc?.connections ?? []).filter(c => c.status === "connected" && c.provider).map(c => c.provider);
  const revOf = ref => { const i = instanceOf(ref); return (doc?.releases ?? []).find(r => r.chart === i.chart && r.space === i.space && r.project === i.project)?.revision ?? 1; };
  return { row, rows, connected, revOf };
}

/**
 * What changing the machine's default of `kind` to `provider` does, read only (RFC 0031 §6): `from` the default now,
 * `choices` what this host can take (the current one marked, those it cannot with why), `follow` each instance whose
 * need follows the default and is bound to another provider, with its revision now and its plan (`changePlan`; `inPlace`
 * before Ready), `kept` those that keep theirs (the reasons of the document, and `unfit` for a need the new provider
 * cannot serve), `services` what leaves the machine through the new provider and `was` through the old one, `signins` the
 * new provider's sign-ins when it is not connected yet, `refused` when this host cannot take it, `same` when nothing
 * changes.
 */
export async function bindingPlan(body, host, { kept: keepReady = true } = {}) {
  const { kind, provider, row: p } = asked(body ?? {});
  let def, connected, follow = [], kept, rows;
  if (DEMO) {
    const d = demoPlan(kind);
    def = d.row; connected = d.connected; rows = d.rows;
    follow = def.follow.filter(f => f.provider !== provider).map(f => { const { scope: _s, ...i } = instanceOf(f.instance); return { instance: f.instance, ...i, need: f.need, from: f.provider, revision: d.revOf(f.instance) }; });
    kept = def.own.map(o => ({ instance: o.instance, need: o.need, provider: o.provider, why: o.why }));
  } else {
    const live = liveDefaults();
    rows = live.rows;
    def = live.rows.find(r => r.kind === kind) ?? { kind, follow: [], own: [] };
    // A channel connected for the machine (its sign-in held when last read), even when no need is bound to it yet:
    // the channels add up, and any of them can become the default (RFC 0040 §2).
    const readings = storedReadings();
    const held = kind === "channel" ? N.providersOf("channel").map(x => x.id).filter(id => SI.channelHeld(id, readings)) : [];
    connected = [...new Set([...ownerSetup().connected, ...Object.values(live.owner), ...held])];
    kept = def.own.map(o => ({ instance: o.instance, need: o.need, provider: o.provider, why: o.why }));
    // The drawer opens on the current provider: whether each agent that follows is Ready starts being read now, for
    // the plan of the provider picked next.
    if (keepReady) warmReady(def.follow.map(f => { const i = instanceOf(f.instance); return { id: i.chart, space: i.scope }; }));
    // The plans are read together (each one only reads), and said in the document's order.
    const read = await Promise.all(def.follow.filter(f => f.provider !== provider).map(async f => {
      const i = instanceOf(f.instance);
      try {
        const r = await changePlan({ id: i.chart, need: f.need, provider, space: i.scope }, host, { kept: keepReady });
        if (r.same) return {};
        return { follow: { instance: f.instance, chart: i.chart, space: i.space, ...(i.project ? { project: i.project } : {}), need: f.need, from: f.provider, revision: r.from.revision,
          ...(r.inPlace ? { inPlace: true } : { plan: r.plan }) } };
      } catch (e) {
        if (e.status === 400) return { kept: { instance: f.instance, need: f.need, provider: f.provider, why: "unfit" } };
        return { kept: { instance: f.instance, need: f.need, provider: f.provider, why: "refused", detail: e.message } };
      }
    }));
    for (const r of read) { if (r.follow) follow.push(r.follow); if (r.kept) kept.push(r.kept); }
  }
  if (!DEMO && !connected.includes(provider) && await keyKept(p)) connected.push(provider);
  const choices = DF.bindingChoices(kind, def.provider, { host, connected, owner: Object.fromEntries(rows.map(r => [r.kind, r.provider])) });
  const mine = choices.find(c => c.provider === provider);
  const was = def.provider ? N.provider(def.provider) : undefined;
  return {
    kind, provider, ...(def.provider ? { from: def.provider } : {}), ...(def.provider === provider && !follow.length ? { same: true } : {}),
    choices, follow, kept, services: servicesOf(p, kind), ...(was ? { was: servicesOf(was, kind) } : {}),
    signins: mine?.connected ? [] : p.signins.map(s => ({ id: s.id, why: s.why })),
    ...(mine?.refused ? { refused: mine.refused } : !mine ? { refused: DF.refusedOn(p, host) ?? { en: "Not offered here.", fr: "Non proposé ici." } } : {}),
  };
}

/**
 * The owner agrees (capability install): the default is written (the answers file, and the default space's binding when
 * it keeps one of the kind), then each instance of the plan is changed to the new provider, a new revision each
 * (`change`), or its current revision rewritten before Ready (`answer`). `revisions`: `{ <instance>: <revision> }` as the
 * plan listed them; 409 Stale when the instances that follow, or one of their revisions, moved since. A failure on one
 * instance is said in `failed` and leaves the others changed.
 */
export async function bind(body, host) {
  if (DEMO) throw err(403, "the demo machine changes nothing", { reason: "Demo" });
  const { kind, provider } = asked(body ?? {});
  const revisions = body?.revisions && typeof body.revisions === "object" && !Array.isArray(body.revisions) ? body.revisions : null;
  if (!revisions) throw err(400, "revisions: { <instance>: <revision> } as the plan listed them");
  const plan = await bindingPlan({ kind, provider }, host, { kept: false });
  if (plan.refused) throw err(409, `${provider} cannot be taken on this machine`, { reason: "Refused", refused: plan.refused });
  const want = Object.keys(revisions).sort().join(), now = plan.follow.map(f => f.instance).sort().join();
  if (want !== now || plan.follow.some(f => revisions[f.instance] !== f.revision)) throw err(409, "the machine changed since the plan: look at it again", { reason: "Stale" });
  const written = writeDefault(kind, provider);
  const changed = [], failed = [];
  for (const f of plan.follow) {
    const i = instanceOf(f.instance);
    try {
      if (f.inPlace) {
        const r = await answer({ id: i.chart, need: f.need, provider, space: i.scope }, host);
        changed.push({ instance: f.instance, revision: r.revision, inPlace: true });
      } else {
        const r = await change({ id: i.chart, need: f.need, provider, revision: f.revision, space: i.scope }, host);
        changed.push({ instance: f.instance, revision: r.revision });
      }
    } catch (e) {
      failed.push({ instance: f.instance, need: f.need, reason: e.body?.reason ?? "Failed", error: e.status ? e.message : "server error" });
    }
  }
  return { kind, provider, written, changed, failed, signins: plan.signins };
}
