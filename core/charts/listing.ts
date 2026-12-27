// What a catalog shows of a chart before it is added (RFC 0019): its card (title, summary, why, icon, categories), what
// it makes (`previews`), what comes with it (`requires.charts`), what it connects (`signins`), what goes online
// (`external.services`), what it takes of the machine (`resources`), and, on this machine, why it cannot be added. Pure:
// the server gives each row of GET /api/charts these fields, an interface draws them.

import { personalizeOf } from "./personalize";
import type { Text } from "../steps/text";
import { supports, type Host, type Support } from "../platform/platform";
import { missing, shortText, type Resources } from "../platform/resources";
import { CHART_STATUSES, previewKind, type ChartStatus } from "./chart";
import { withAsked } from "./asked";
import { bind, provider, siteService, type NeedKind, type Setup } from "./needs";
import { connectsOf, type Connects } from "./connects";
import { groupProblems, type Value, type ValueGroup, type When } from "./values";
import { NOT_ALONE, notAlone, signinTitle } from "./plan";
import { pluginAlone } from "../plugins/expand";

export interface ListedPreview { file: Text; kind: "image" | "audio"; caption: Text; when?: When }
export interface ChartListing {
  status: ChartStatus;
  /**
   * Listed as a card: it has a category, or it is announced, or it is a plugin alone (alta-plugin-0.1 §8), and it is not a
   * connector. Any other chart only comes with another one; a connector is set up with the machine's connections (RFC 0031 §1).
   */
  listed: boolean;
  /** A connector: what it connects the machine to (its `connects`, RFC 0031 §1). */
  connects?: Connects;
  /** What it uses (RFC 0031 §7): its needs and the connectors it requires, each said connected on this machine or not. */
  uses: ListedUse[];
  categories: string[];
  why?: Text;
  /** The icon's file in the chart folder (served by GET /api/charts/file). */
  icon?: string;
  previews: ListedPreview[];
  /** Once installed, an agent settles in a conversation what the owner wants from it (RFC 0056). */
  personalized?: true;
  resources?: Resources;
  /** What its parts download is on this machine already (`parts[].downloads`, RFC 0060): the server says it. */
  downloaded?: true;
  /** The charts installed first (`requires.charts`), in order; `optional`: only when the owner wants it. */
  /** `when`: the answer that asks for it, as the chart writes it (a value of the chart). */
  comesWith: { id: string; optional?: true; when?: { value: string; is: string[] } }[];
  /** A bundle (RFC 0037): how many charts it installs in one go, its members being `comesWith`. Absent for any other chart. */
  pack?: number;
  /** What it connects, by sign-in: its executor and, for a sign-in tool, the tool. */
  /** Each sign-in, with the name of the service it opens (`service`) when the chart lists it. */
  /** `when`: the answer that brings it, as the chart writes it (a value of the chart). */
  signins: { id: string; use: string; title?: Text; tool?: string; flow?: string; service?: string; when?: { value: string; is: string[] } }[];
  /**
   * It gives the machine's main agent automations (`agent: "main"`, alta-chart §9): that agent does the work, with its own
   * model.
   */
  main?: true;
  /** The values asked when it is added though they have a default: which agent gets a plugin installed alone, on a machine of several. */
  ask?: string[];
  /** Answers of the release said by a name the chart cannot know (the agent that has a plugin), by value. */
  valueNames?: Record<string, Text>;
  /** The values shown together (`groups`, RFC 0055). */
  groups?: ValueGroup[];
  /** The online services it talks to, and what leaves the machine. */
  services: { id: string; name: string; account?: string; data?: string[]; required?: boolean; when?: { value: string; is: string[] } }[];
  /** Why this machine cannot take it, in a sentence (its resources, else a need no provider here fits). */
  off?: Text;
}

/**
 * One thing a chart uses, for a card's "Uses" line (RFC 0031 §7): a need (its id, its kind, the provider it goes with on
 * this machine when one does) or a connector it requires (`requires.charts`). `connected`: already connected here (the
 * need's provider is bound with nothing left to connect; the connector has a release on this machine). `optional`: an
 * optional need, or a required chart marked `optional`.
 */
export type ListedUse =
  | { need: string; kind: NeedKind; provider?: string; connected: boolean; optional?: true }
  | { chart: string; connects: Connects["kind"]; connected: boolean; optional?: true; when?: { value: string; is: string[] } };

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const isText = (t: unknown): t is { en: string; fr: string } => isObj(t) && typeof t.en === "string" && typeof t.fr === "string";

/** The answer that asks for a required chart, its answers as words. */
const whenOf = (r: Record<string, unknown>) =>
  (isObj(r.when) && typeof r.when.value === "string" && Array.isArray(r.when.is) ? { when: { value: r.when.value, is: r.when.is.map(String) } } : {});

const OS_NAME: Record<string, string> = { macos: "macOS", linux: "Linux", windows: "Windows" };
const NEED_WORDS: Record<string, Text> = {
  gui: { en: "a screen session", fr: "une session à l'écran" }, audio: { en: "sound", fr: "le son" },
  gpu: { en: "a graphics processor", fr: "un processeur graphique" }, keychain: { en: "a keychain", fr: "un trousseau" },
  sudo: { en: "administrator rights", fr: "les droits d'administration" }, terminal: { en: "a terminal", fr: "un terminal" },
  "local-device": { en: "a device nearby", fr: "un appareil à proximité" },
};
/** Why a chart does not run on this machine at all, in a sentence; undefined when it does. */
function supportWords(s: ReturnType<typeof supports>, host: Host): Text | undefined {
  if (s.ok) return undefined;
  if (s.reason === "os") { const on = (s.detail ?? "").replace(/^only on /, "").split(", ").map(x => OS_NAME[x] ?? x).join(", "); return { en: `Runs on ${on} only.`, fr: `Tourne sur ${on} seulement.` }; }
  if (s.reason === "hosted") return { en: "Not on a hosted machine.", fr: "Pas sur une machine hébergée." };
  if (s.reason === "arch") return { en: `Not on this processor (${host.arch}).`, fr: `Pas sur ce processeur (${host.arch}).` };
  if (s.reason === "version") { const v = (s.detail ?? "").replace(/^needs \S+ /, "").replace(/ or later$/, ""); return { en: `Needs ${OS_NAME[host.os] ?? host.os} ${v} or later.`, fr: `Demande ${OS_NAME[host.os] ?? host.os} ${v} ou plus récent.` }; }
  if (s.reason === "needs") {
    const ns = (s.detail ?? "").replace(/^needs /, "").split(", ").map(n => NEED_WORDS[n] ?? { en: n, fr: n });
    return { en: `Needs ${ns.map(n => n.en).join(", ")}.`, fr: `Demande ${ns.map(n => n.fr).join(", ")}.` };
  }
  return { en: "Not on this machine.", fr: "Pas sur cette machine." };
}

/**
 * What a chart uses (RFC 0031 §7), pure: each need, in the chart's order, with the provider it goes with on this machine
 * (bound, to connect or preselected: `bind`), connected when bound with nothing left to connect (and, for a provider a
 * chart puts on the machine, that chart installed); then each chart of its
 * `requires.charts` that is a connector (`charts`: the catalog's charts, by id), connected when it is installed here
 * (`installed`: the ids with a release on this machine). Without a host, a need names no provider.
 */
export function usesOf(c: unknown, { host, setup = {}, charts = {}, installed = [] }: { host?: Host; setup?: Setup; charts?: Readonly<Record<string, unknown>>; installed?: readonly string[] } = {}): ListedUse[] {
  const o = isObj(c) ? c : {};
  const out: ListedUse[] = [];
  if (isObj(o.needs)) for (const b of Object.values(bind(o as never, setup, host))) {
    const goes = host && b.provider && b.status !== "skip" && b.status !== "unmet" ? b.provider : undefined;
    // Connected: nothing left to connect, and the chart that puts the provider on the machine installed.
    const via = goes ? provider(goes)?.chart : undefined;
    // A provider proposed because it is already connected (rule 5), or one that needs no sign-in, is connected too.
    const ready = b.status === "bound" || (b.status === "choose" && b.rule === 5) || (!!goes && !provider(goes)?.signins.length);
    out.push({ need: b.need, kind: b.kind, ...(goes ? { provider: goes } : {}), connected: !!goes && ready && (!via || installed.includes(via)), ...(b.optional ? { optional: true as const } : {}) });
  }
  const req = isObj(o.requires) && Array.isArray(o.requires.charts) ? o.requires.charts : [];
  for (const r of req.filter(isObj)) {
    const k = typeof r.id === "string" ? connectsOf(charts[r.id]) : undefined;
    if (k) out.push({ chart: r.id as string, connects: k.kind, connected: installed.includes(r.id as string), ...(r.optional === true ? { optional: true as const } : {}), ...whenOf(r) });
  }
  return out;
}

/**
 * The listing of a chart as read from its folder (fields it does not have are left out or empty). `charts` and
 * `installed` say which charts it requires are connectors and which are installed (`usesOf`).
 */
export function listingOf(c: unknown, host?: Host, setup: Setup = {}, more: { charts?: Readonly<Record<string, unknown>>; installed?: readonly string[] } = {}): ChartListing {
  const o = isObj(c) ? withAsked(c) : {};
  const connects = connectsOf(o);
  const status = (CHART_STATUSES as readonly unknown[]).includes(o.status) ? (o.status as ChartStatus) : "ready";
  const categories = Array.isArray(o.categories) ? o.categories.filter((x): x is string => typeof x === "string") : [];
  const previews = (Array.isArray(o.previews) ? o.previews : []).flatMap((p): ListedPreview[] => {
    const kind = isObj(p) ? previewKind(isObj(p.file) ? p.file.en : p.file) : undefined;
    return isObj(p) && kind && isText(p.caption) ? [{ file: p.file as Text, kind, caption: p.caption, ...(isObj(p.when) ? { when: p.when as unknown as When } : {}) }] : [];
  });
  const req = isObj(o.requires) && Array.isArray(o.requires.charts) ? o.requires.charts : [];
  const comesWith = req.filter(isObj).filter(r => typeof r.id === "string").map(r => ({ id: r.id as string, ...(r.optional === true ? { optional: true as const } : {}), ...whenOf(r) }));
  const svc = isObj(o.external) && Array.isArray(o.external.services) ? o.external.services : [];
  // The service a sign-in opens: the one of its id, else of its tool, else the one whose hosts it signs in to.
  const serviceOf = (id: string, tool: unknown, hosts: string[]) => svc.filter(isObj).find(s => s.id === id)
    ?? svc.filter(isObj).find(s => s.id === tool)
    ?? svc.filter(isObj).find(s => Array.isArray(s.hosts) && s.hosts.some(h => hosts.includes(String(h))));
  const signins = Object.entries(isObj(o.signins) ? o.signins : {}).filter(([, s]) => isObj(s)).map(([id, s]) => {
    const x = s as Record<string, unknown>, a = isObj(x.args) ? x.args : {};
    const hosts = typeof a.hosts === "string" ? a.hosts.split(",").map(h => h.trim()) : Array.isArray(a.hosts) ? a.hosts.map(String) : [];
    const named = serviceOf(id, a.tool, hosts);
    const w = isObj(x.when) && typeof x.when.value === "string" && Array.isArray(x.when.is) ? { value: x.when.value, is: x.when.is.map(String) } : undefined;
    return { id, use: String(x.use ?? ""), title: signinTitle(String(x.use ?? ""), a, id), ...(typeof a.tool === "string" ? { tool: a.tool } : {}), ...(typeof a.flow === "string" ? { flow: a.flow } : {}),
      ...(named && typeof named.name === "string" ? { service: named.name } : {}), ...(w ? { when: w } : {}) };
  });
  const services = svc.filter(isObj).map(s => ({
    id: String(s.id ?? ""), name: String(s.name ?? s.id ?? ""), ...(typeof s.account === "string" ? { account: s.account } : {}),
    ...(Array.isArray(s.data) ? { data: s.data.filter((x): x is string => typeof x === "string") } : {}), ...(s.required === false ? { required: false } : {}),
    // Used for one answer of a value only (a voice service, when that voice is picked).
    ...(isObj(s.when) && typeof s.when.value === "string" && Array.isArray(s.when.is) ? { when: { value: s.when.value, is: s.when.is.map(String) } } : {}),
  }));
  // What a need's provider sends online goes with it (the voice of the briefs with the OpenAI API): the providers the
  // needs go with on this machine, bound, to connect or preselected.
  if (host && isObj(o.needs)) for (const b of Object.values(bind(o as never, setup, host))) {
    const sv = b.provider && b.status !== "skip" && b.status !== "unmet" ? provider(b.provider)?.service : undefined;
    const had = sv && services.find(x => x.name === sv.name);
    // Bound now: it goes online whatever the values answer.
    if (had) delete had.when;
    else if (sv) services.push({ id: b.provider!, name: sv.name, ...(sv.account ? { account: sv.account } : {}) });
    // A browser goes online to its sites: each one is named (Facebook, Instagram, X for the people digest).
    if (b.kind === "browser" && b.provider && b.status !== "skip" && b.status !== "unmet") (b.sites ?? []).forEach((site, i) => {
      const x = siteService(b.need, site, i, b.optional);
      if (!services.some(y => y.name === x.name)) services.push({ id: x.id, name: x.name, account: x.account, data: [...x.data], ...(b.optional ? { required: false } : {}) });
    });
  }
  const byMain = (Array.isArray(o.automations) ? o.automations : []).filter(isObj).filter(a => a.agent === "main");
  const groups = isObj(o.values) && Array.isArray(o.groups) && !groupProblems(o.groups, o.values as Record<string, Value>).length ? (o.groups as ValueGroup[]) : undefined;
  const resources = isObj(o.resources) ? (o.resources as Resources) : undefined;
  let off: Text | undefined = notAlone(o) ? NOT_ALONE : undefined;
  if (host) {
    if (!off) off = supportWords(supports(o.support as Support | undefined, host), host);
    if (!off) off = shortText(missing(resources, host)) ?? undefined;
    if (!off && isObj(o.needs)) off = Object.values(bind(o as never, setup, host)).find(b => b.status === "unmet")?.reason ?? undefined;
  }
  return {
    status, listed: !connects && (categories.length > 0 || status === "soon" || !!pluginAlone(c)), categories, ...(connects ? { connects } : {}),
    uses: usesOf(o, { host, setup, ...more }),
    ...(isText(o.why) ? { why: o.why } : {}), ...(typeof o.icon === "string" ? { icon: o.icon } : {}),
    previews, ...(personalizeOf(o) ? { personalized: true as const } : {}), ...(resources ? { resources } : {}), comesWith, ...(o.kind === "bundle" ? { pack: comesWith.length } : {}), signins, services, ...(byMain.length ? { main: true as const } : {}), ...(groups ? { groups } : {}), ...(off ? { off } : {}),
  };
}

/** The files of a chart a catalog may serve: its icon and its previews (shown or played, never run). */
export function servedFiles(c: unknown): string[] {
  const l = listingOf(c);
  return [...(l.icon ? [l.icon] : []), ...l.previews.flatMap(p => (isObj(p.file) ? [p.file.en, p.file.fr] : [p.file]) as string[])];
}
