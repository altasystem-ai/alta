// Adding a chart to a space, and acting on an instance of a space, over the routes that exist (alta-spaces-0.1 §7,
// server/routes/charts.mjs): the catalog of one space (`GET /api/charts?space=`), the client of the setup with the space
// named in every request about an instance (`space` of `/api/charts/*`), and the channel group a channel need goes to
// (`POST /api/charts/answer { id, space, need, talk }`, before the release is Ready).
//
// The page computes nothing of the machine's state: why a chart cannot be added is the catalog's (`blocked`, `installed`,
// `removing`, `installable`, `off`), the role it brings is the chart's (`roles`, alta-chart-extensions-0.2 §3b), the groups of a
// space are the machine's document's (`spaces[].talk`, alta-system-1 §3a). `addRows` only arranges them.
import type { SystemDocument } from "../../../../core/system/document";
import type { Talk } from "../../../../core/spaces/spaces";
import { LEAD_ROLE } from "../../../../core/spaces/spaces";
import { DEFAULT_SPACE } from "../../../../core/spaces/space-id";
import { planUid } from "../../../../core/charts/plan-uid";
import { PROVIDERS } from "../../../../core/charts/needs";
import { callerOver, fetchTransport, type AltaClient, type ClientOptions, type Transport } from "../client";
import type { ListedChart } from "./system";
import type { Text } from "../model";

/** A row of `GET /api/charts?space=`: where the chart would be installed, what its space lacks, the roles it brings. */
export type SpaceChart = ListedChart & {
  /** `machine`, the space named, or `project` for a chart installed once per project of the space (RFC 0029 §3). */
  scope?: string;
  /** What its space lacks (RFC 0020 §4): greyed, never hidden. */
  blocked?: { state: "Blocked"; reason: "RoleMissing" | "ConnectionMissing" | string; detail?: string; roles?: string[]; servers?: string[] };
  /** The roles its agents would hold in the space (`space.roles`): none, a member. */
  roles?: Record<string, string>;
  /** Its agents that are, or would be, the machine's main agent in the space (`space.main`, alta-spaces-0.1 §4). */
  onMain?: string[];
  removing?: true;
};

/** Why a chart of a space cannot be added now, as the catalog says it. */
export type AddWhy =
  | { why: "installed"; version: string }
  | { why: "removing" }
  | { why: "blocked"; reason: string; detail?: string; roles?: string[]; servers?: string[] }
  | { why: "off"; text?: Text; detail?: string };

/** One chart the catalog of a space offers: its words, the role it brings, what it needs, why not yet. */
export interface AddRow {
  id: string; version: string; title: Text; summary?: Text;
  /** `lead` when one of its agents holds the role `lead`, else `member`; `roles`: every role word it gives. */
  role: "lead" | "member"; roles: string[];
  /** It gives the machine's main agent the work of its role in this space (its directing), creating no agent of its own. */
  onMain: boolean;
  agents: { id: string; name: Text; summary?: Text }[];
  /** Its needs as the catalog binds them for this machine: kind, the provider proposed, whether it is asked. */
  needs: { need: string; kind: string; provider?: string; label?: Text; status?: string; optional?: boolean }[];
  /** The online services and the charts it comes with (RFC 0019), as the catalog lists them. */
  services: { id: string; name: string }[];
  comesWith: string[];
  /** Undefined: it can be added now. */
  not?: AddWhy;
}

const textOr = (t: unknown, id: string): Text => (t && typeof t === "object" ? t as Text : { en: id, fr: id });

/** Why a row cannot be added, from the catalog's own fields; undefined when it can. */
export function whyNot(c: SpaceChart): AddWhy | undefined {
  if (c.removing) return { why: "removing" };
  if (c.installed) return { why: "installed", version: c.installed };
  if (c.blocked) return { why: "blocked", reason: c.blocked.reason, ...(c.blocked.detail ? { detail: c.blocked.detail } : {}), ...(c.blocked.roles ? { roles: c.blocked.roles } : {}), ...(c.blocked.servers ? { servers: c.blocked.servers } : {}) };
  if ((c.status ?? "ready") !== "ready" || c.off || c.installable?.ok === false) {
    return { why: "off", ...(c.off ? { text: c.off as Text } : {}), ...(c.installable && c.installable.ok === false ? { detail: c.installable.detail } : {}) };
  }
  return undefined;
}

/** The scope word a catalog gives a chart installed once per project (RFC 0029 §3). */
export const PROJECT_SCOPE = "project";

/**
 * The charts of the catalog that go in the space `space` (scope `space`, as the server says), each with its role,
 * what it needs and why it cannot be added yet: the lead first, then those that can be added, then the others. With
 * `project`, the charts installed once per project instead (scope `project`), as the catalog of that project says them.
 */
export function addRows(catalog: readonly SpaceChart[], space: string, project?: string): AddRow[] {
  return catalog.filter(c => (project !== undefined ? c.scope === PROJECT_SCOPE : c.scope === space)).map(c => {
    const roles = Object.keys(c.roles ?? {}).sort((a, b) => Number(b === LEAD_ROLE) - Number(a === LEAD_ROLE) || a.localeCompare(b));
    const not = whyNot(c);
    return {
      id: c.id, version: c.version, title: textOr(c.title, c.id), ...(c.summary ? { summary: c.summary } : {}),
      role: roles.includes(LEAD_ROLE) ? "lead" as const : "member" as const, roles, onMain: (c.onMain ?? []).length > 0,
      agents: (c.agents ?? []).map(a => ({ id: a.id, name: a.name, ...(a.summary ? { summary: a.summary } : {}) })),
      needs: Object.entries(c.needs ?? {}).map(([need, b]) => {
        const x = b as { kind?: string; provider?: string; status?: string; optional?: boolean };
        const label = PROVIDERS.find(p => p.id === x.provider)?.label as Text | undefined;
        return { need, kind: x.kind ?? need, ...(x.provider ? { provider: x.provider } : {}), ...(label ? { label } : {}), ...(x.status ? { status: x.status } : {}), ...(x.optional ? { optional: true } : {}) };
      }),
      services: (c.services ?? []).map(s => ({ id: s.id, name: s.name })).filter((s, i, all) => all.findIndex(y => y.name === s.name) === i),
      comesWith: (c.comesWith ?? []).filter(x => !x.when).map(x => x.id),
      ...(not ? { not } : {}),
    };
  }).sort((a, b) => Number(b.role === "lead") - Number(a.role === "lead") || Number(!!a.not) - Number(!!b.not) || a.id.localeCompare(b.id));
}

/** The channel groups of a space, as the machine's document lists them; those of one provider when it is given. */
export function spaceTalk(doc: Pick<SystemDocument, "spaces"> | null | undefined, space: string, provider?: string): Talk[] {
  const all = doc?.spaces.find(s => s.id === space)?.talk ?? [];
  return provider ? all.filter(g => g.provider === provider) : [...all];
}

/**
 * How the server names an instance a client asks the install of (`GET /api/game?install=`): `<space>/<chart>` for a
 * chart of space scope in a space other than `default`, the bare id otherwise (core/charts/plan-uid.ts).
 */
export const instanceKey = (chart: string, scope: string | undefined): string =>
  scope && scope !== "machine" && scope !== DEFAULT_SPACE ? `${scope}/${chart}` : chart;
/** The space that names a chart's quests in a space's install: none for a chart of the machine scope. */
export const questSpace = (catalog: readonly SpaceChart[], space: string) => (id: string): string | undefined =>
  catalog.find(c => c.id === id)?.scope === "machine" ? undefined : space;

/**
 * The charts the install of `chart` in `space` asks for first and that its space does not have yet (its
 * `requires-<id>` steps, alta-chart §15), in the order they are installed: read on the served install quest of each
 * (`core.<space>.<chart>.install`, or `core.<chart>.install` for a chart of the machine scope), installed or not as the
 * catalog of the space says.
 */
export function requiresInSpace(game: unknown, chart: string, space: string, catalog: readonly SpaceChart[]): string[] {
  type Q = { uid?: string; steps?: { id?: string; check?: { type?: string; id?: string } }[] };
  const quests = ((game as { game?: { branches?: { quests?: Q[] }[] } })?.game?.branches ?? []).flatMap(b => b.quests ?? []);
  const at = questSpace(catalog, space);
  const has = (id: string) => !!catalog.find(c => c.id === id)?.installed;
  const out: string[] = [];
  const visit = (id: string, depth: number) => {
    const q = quests.find(x => x.uid === planUid(id, at(id)));
    for (const st of q?.steps ?? []) {
      const req = st.check?.type === "chart" && /^requires-/.test(String(st.id)) ? st.check.id : undefined;
      if (!req || has(req) || out.includes(req) || depth > 4) continue;
      visit(req, depth + 1);
      out.push(req);
    }
  };
  visit(chart, 0);
  return out;
}

/** A channel group picked for a channel need of the chart being added (`talk`: the group's id in the space). */
export interface TalkPick { chart: string; need: string; talk: string; provider: string }

/**
 * The client of the setup for one space: every request about an instance names the space (`space` of
 * `/api/charts/consent`, `/answer`, `/drive`, `/change/plan`, `/change`, `/remove`, `/forget`, `/install`, `/update/plan`, `/update`, `/pin`, `/unpin`, and
 * `?space=` of `/history`); the rest goes through as it is. A chart of the machine scope is found there whatever space
 * is named (alta-spaces-0.1 §7). `talk`: the groups picked, each sent once its need is bound to the group's provider
 * (`POST /api/charts/answer { id, space, need, talk }`) after the consent wrote the release; `said` hears the answer.
 */
export function spaceClient(base: AltaClient, space: string, o: { transport?: Transport; token?: () => string; talk?: () => readonly TalkPick[]; said?(pick: TalkPick, error?: unknown): void; project?: string } = {}): AltaClient {
  const call0 = callerOver(o.transport ?? fetchTransport(), { token: o.token });
  // A project instance (RFC 0029 §3): `project` goes next to `space` in every request about the instance.
  const call = <T,>(method: Parameters<typeof call0>[0], path: string, body?: unknown): Promise<T> =>
    call0<T>(method, path, o.project !== undefined && body && typeof body === "object" ? { ...(body as object), project: o.project } : body);
  const where = `space=${encodeURIComponent(space)}${o.project !== undefined ? `&project=${encodeURIComponent(o.project)}` : ""}`;
  const sent = new Set<string>();
  const bound = new Map<string, string>();
  const consented = new Set<string>();
  /** The groups whose need is now bound to their provider, on a release written: each sent once. */
  const sendTalk = async (chart: string) => {
    if (!consented.has(chart)) return;
    for (const p of o.talk?.() ?? []) {
      const k = `${p.chart}/${p.need}`;
      if (p.chart !== chart || sent.has(k) || bound.get(k) !== p.provider) continue;
      sent.add(k);
      try { await call("POST", "/api/charts/answer", { id: p.chart, space, need: p.need, talk: p.talk }); o.said?.(p); } catch (e) { o.said?.(p, e); }
    }
  };
  return {
    ...base,
    async chartConsent(id, how) {
      const r = await call<Awaited<ReturnType<AltaClient["chartConsent"]>>>("POST", "/api/charts/consent", { id, space, ...(how?.adding ? { adding: true } : {}) });
      consented.add(id);
      // A need already bound with no question (the catalog's provider) goes to its group now.
      for (const p of o.talk?.() ?? []) if (p.chart === id && !bound.has(`${id}/${p.need}`)) bound.set(`${id}/${p.need}`, p.provider);
      await sendTalk(id);
      return r;
    },
    async chartAnswer(a) {
      const r = await call<Awaited<ReturnType<AltaClient["chartAnswer"]>>>("POST", "/api/charts/answer", { ...a, space });
      if ("need" in a) { bound.set(`${a.id}/${a.need}`, a.provider); consented.add(a.id); await sendTalk(a.id); }
      return r;
    },
    chartDrive: (id, rewrite) => call("POST", "/api/charts/drive", { id, space, ...(rewrite?.length ? { rewrite } : {}) }),
    chartChangePlan: a => call("POST", "/api/charts/change/plan", { ...a, space }),
    chartChange: a => call("POST", "/api/charts/change", { ...a, space }),
    chartHistory: id => call("GET", `/api/charts/history?id=${encodeURIComponent(id)}&${where}`),
    chartRemovePlan: id => call("POST", "/api/charts/remove/plan", { id, space }),
    chartRemove: id => call("POST", "/api/charts/remove", { id, space }),
    chartForget: id => call("POST", "/api/charts/forget", { id, space }),
    chartInstall: a => call("POST", "/api/charts/install", { ...a, space }),
    chartUpdatePlan: id => call("POST", "/api/charts/update/plan", { id, space }),
    chartUpdate: a => call("POST", "/api/charts/update", { ...a, space }),
    chartUpdates: ({ id, on, reason }) => call("POST", on ? "/api/charts/unpin" : "/api/charts/pin", on ? { id, space } : { id, reason, space }),
    chartPreferences: id => call("GET", `/api/charts/preferences?id=${encodeURIComponent(id)}&${where}`),
    chartPreferencesSave: a => call("POST", "/api/charts/preferences", { ...a, space }),
    chartPreferencesBack: id => call("POST", "/api/charts/preferences", { id, space, before: true }),
    chartPersonalize: id => call("POST", "/api/charts/personalize", { id, space }),
  };
}

/** The catalog of one space (`GET /api/charts?space=<id>`): 404 for a space not on the machine. */
export interface SpaceCatalogSource {
  /** With `project`: `GET /api/charts?space=<id>&project=<id>`, what is installed in that project. */
  catalog(space: string, project?: string): Promise<SpaceChart[]>;
  mode(): "live" | "demo";
}

export function spaceCatalogSource(o: ClientOptions = {}): SpaceCatalogSource {
  const token = () => (typeof o.token === "function" ? o.token() : o.token) ?? "";
  return spaceCatalogSourceOver(fetchTransport(o), { token });
}

export function spaceCatalogSourceOver(transport: Transport, o: { token?: () => string } = {}): SpaceCatalogSource {
  const call = callerOver(transport, o);
  return {
    catalog: (space, project) => call<{ charts?: SpaceChart[] }>("GET", `/api/charts?space=${encodeURIComponent(space)}${project !== undefined ? `&project=${encodeURIComponent(project)}` : ""}`).then(r => r.charts ?? []),
    mode: () => "live",
  };
}
