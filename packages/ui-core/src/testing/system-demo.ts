// The System view's demo source: the demo machine's document as it is (content/demo/system.demo.json, alta.system/1,
// the one `alta --demo` serves: Maya's Mac, seven charts installed (two of them in the example space `bakery`), a proof repaired last night, a todo, an agent made by
// hand outside any chart) and a catalog read from the charts' own chart.json, as GET /api/charts lists them, with two
// charts only available. Nothing here changes the document; nothing talks to a server. The view says it is the demo.
//
// `{ fail: true }` answers an error, `{ empty: true }` a bare machine, `{ unread: true }` a machine not read yet.
import doc from "../../../../content/demo/system.demo.json";
import altaOs from "../../../../engine/chart.json";
import coreAgents from "../../../../agents/chart.json";
import briefing from "../../../../modules/briefing/chart.json";
import google from "../../../../modules/google/chart.json";
import rhythms from "../../../../modules/rhythms/chart.json";
import localVoice from "../../../../modules/local-voice/chart.json";
import peopleDigest from "../../../../modules/people-digest/chart.json";
import ipad from "../../../../modules/ipad/chart.json";
import remarkable from "../../../../modules/remarkable/chart.json";
import localTranscription from "../../../../modules/local-transcription/chart.json";
import driveIngest from "../../../../modules/external-drive-ingest/chart.json";
import teamLead from "../../../../modules/team-lead/chart.json";
import marketingMachine from "../../../../modules/marketing-machine/chart.json";
import altaArchitecture from "../../../../modules/alta-architecture/chart.json";
import { fromShort } from "../../../../core/charts/short";
import { listingOf } from "../../../../core/charts/listing";
import { osViewsOf } from "../../../../core/os/extension";
import { bind, NEED_DATA, PROVIDERS, type NeedKind } from "../../../../core/charts/needs";
import { bindingChoices } from "../../../../core/system/defaults";
import type { BindingPlan } from "../flows/accounts";
import { compare } from "../../../../core/charts/semver";
import type { Host } from "../../../../core/platform/platform";
import type { SystemDocument } from "../../../../core/system/document";
import type { ListedChart, SystemSource } from "../flows/system";
import type { Text } from "../model";

/** The demo machine's document, as `alta --demo` serves it (its `at` aside, set there to the moment it is served). */
export const DEMO_SYSTEM = doc as SystemDocument;

type ChartJson = {
  id: string; version: string; kind: string; origin?: string; title?: Text; summary?: Text;
  agents?: { id: string; name?: Text; summary?: Text }[]; main?: { name?: unknown }; values?: Record<string, unknown>; needs?: unknown;
};
/** The demo's Mac (64 GB, Apple silicon): what the catalog says this machine can take. */
const DEMO_HOST: Host = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "audio", "keychain", "terminal", "local-device", "sudo"], machine: { cpu: 12, memory: 64 * 2 ** 30, disk: 900 * 2 ** 30, gpu: true } };
const installed = new Map(DEMO_SYSTEM.releases.map(r => [r.chart, r.version]));
const pinned = new Set(DEMO_SYSTEM.releases.filter(r => r.pinned).map(r => r.chart));
/** The demo machine's owner setup, as a demo server reads it from the same document: its defaults (and its channel) are
 *  the owner's answers, its connected providers connected (server/lib/releases.mjs `demoSetup`). */
const DEMO_CONNECTED = DEMO_SYSTEM.connections.filter(c => c.status === "connected" && c.provider).map(c => c.provider!);
const DEMO_CHANNEL = DEMO_CONNECTED.find(p => PROVIDERS.find(x => x.id === p)?.kind === "channel");
const DEMO_SETUP = {
  owner: { ...(DEMO_CHANNEL ? { channel: DEMO_CHANNEL } : {}), ...Object.fromEntries(DEMO_SYSTEM.defaults.filter(d => d.provider).map(d => [d.kind, d.provider!])) },
  connected: DEMO_CONNECTED,
};
/** A chart's row of GET /api/charts (server/lib/releases.mjs `catalog`, `catalogAgents`, `viewsOf`), from its chart.json. */
function row(c: ChartJson): ListedChart {
  const agents = (c.agents ?? []).map(a => ({ id: a.id, name: a.name ?? { en: a.id, fr: a.id }, ...(a.summary ? { summary: a.summary } : {}) }));
  if (c.kind === "system" && c.main) agents.push({ id: "main", name: { en: "Main agent", fr: "Agent principal" } });
  const have = installed.get(c.id);
  return {
    id: c.id, version: c.version, kind: c.kind, origin: c.origin ?? "community", ...(c.title ? { title: c.title } : {}),
    ...(c.summary ? { summary: c.summary } : {}), ...(have ? { installed: have } : {}), agents,
    // A newer version than the one installed: waiting while its automatic updates are off, else due.
    ...(have && compare(have, c.version) < 0 ? { update: pinned.has(c.id) ? "pinned" as const : "due" as const } : {}), ...listingOf(c, DEMO_HOST, DEMO_SETUP, { charts: CHARTS, installed: [...installed.keys()] }),
    ...(c.values ? { values: c.values } : {}), ...(c.needs ? { needs: bind(c as never, DEMO_SETUP, DEMO_HOST) } : {}),
    ...(osViewsOf(c) ? { views: osViewsOf(c) } : {}),
  };
}

/** The charts the demo's catalog reads, by id: which charts a chart requires are connectors (RFC 0031 §7). */
const ALL = [altaOs, briefing, coreAgents, google, rhythms, teamLead, marketingMachine, altaArchitecture, localVoice, peopleDigest, ipad, remarkable, localTranscription, driveIngest].map(c => fromShort(c)) as unknown as ChartJson[];
const CHARTS: Record<string, unknown> = Object.fromEntries(ALL.map(c => [c.id, c]));

/** The demo's catalog: the installed charts (those of the space bakery among them, its project Site's team too), then the ones only available. */
export const DEMO_CATALOG: ListedChart[] = ALL.map(row);

/** The demo's source. `delay` (ms) makes the loading state visible. */
export function systemDemo(o: { fail?: boolean; empty?: boolean; unread?: boolean; delay?: number } = {}): SystemSource {
  const wait = <T>(x: () => T) => new Promise<T>((ok, ko) => setTimeout(() => { try { ok(x()); } catch (e) { ko(e); } }, o.delay ?? 0));
  const boom = () => { throw Object.assign(new Error("network"), { code: "network", status: 0 }); };
  return {
    system: () => wait(() => (o.fail ? boom() : o.unread ? null : o.empty ? { ...DEMO_SYSTEM, spaces: DEMO_SYSTEM.spaces.map(s => ({ ...s, sync: "unknown" as const, health: "unknown" as const, roles: {}, ...(s.projects ? { projects: s.projects.map(p => ({ ...p, sync: "unknown" as const, health: "unknown" as const })) } : {}) })), releases: [], todo: [], outside: [],
      // Nothing connected yet, the first setup not started: what this machine could take stays available.
      connections: DEMO_SYSTEM.connections.filter(c => c.status !== "connected"), setup: { done: false, steps: DEMO_SYSTEM.setup.steps, left: DEMO_SYSTEM.setup.steps }, defaults: [] } : structuredClone(DEMO_SYSTEM))),
    charts: () => wait(() => (o.fail ? boom() : structuredClone(o.empty || o.unread ? DEMO_CATALOG.filter(c => !c.installed) : DEMO_CATALOG))),
    mode: () => "demo",
    bindingPlan: (kind, to) => wait(() => (o.fail ? boom() : demoBindingPlan(kind as NeedKind, to))),
    // The demo machine changes nothing: the agreement is refused, as a demo server refuses it (403).
    bind: () => wait(() => { throw Object.assign(new Error("the demo machine changes nothing"), { code: "demo", status: 403, reason: "Demo" }); }),
  };
}

/**
 * The plan of changing a default on the demo machine, as a demo server answers it (server/system/binding.mjs): its
 * document's defaults, what the demo's Mac can take, no instance's own plan.
 */
export function demoBindingPlan(kind: NeedKind, to: string): BindingPlan {
  const row = DEMO_SYSTEM.defaults.find(d => d.kind === kind) ?? { kind, follow: [], own: [] };
  const connected = DEMO_SYSTEM.connections.filter(c => c.status === "connected" && c.provider).map(c => c.provider!);
  const p = PROVIDERS.find(x => x.id === to && x.kind === kind);
  if (!p) throw Object.assign(new Error(`${to}: a provider of ${kind}`), { code: "error", status: 400, reason: "Provider" });
  const services = (x: typeof p) => (x.local || !x.service ? [] : [{ name: x.service.name, hosts: [...x.service.hosts], account: x.service.account, data: [NEED_DATA[kind]] }]);
  const choices = bindingChoices(kind, row.provider, { host: DEMO_HOST, connected, owner: Object.fromEntries(DEMO_SYSTEM.defaults.flatMap(d => (d.provider ? [[d.kind, d.provider]] : []))) });
  const mine = choices.find(c => c.provider === to);
  const was = PROVIDERS.find(x => x.id === row.provider);
  const follow = row.follow.filter(f => f.provider !== to).map(f => {
    const [space, rest = ""] = f.instance.split("/"); const [chart, project] = rest.split("@");
    const r = DEMO_SYSTEM.releases.find(x => x.chart === chart && x.space === space && x.project === project);
    return { instance: f.instance, chart, space, ...(project ? { project } : {}), need: f.need, from: f.provider, revision: r?.revision ?? 1 };
  });
  return {
    kind, provider: to, ...(row.provider ? { from: row.provider } : {}), ...(row.provider === to ? { same: true as const } : {}),
    choices, follow, kept: row.own.map(x => ({ instance: x.instance, need: x.need, provider: x.provider, why: x.why })),
    services: services(p), ...(was ? { was: services(was) } : {}),
    signins: mine?.connected ? [] : p.signins.map(s => ({ id: s.id, why: s.why as Text })),
    ...(mine?.refused ? { refused: mine.refused } : {}),
  };
}
