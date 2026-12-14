// The Charts view: what the agent can do next (the catalog of GET /api/charts, RFC 0019), what each chart added does on
// this machine (the system state document alta.system/1), and the guide that adds one (alta-onboarding 0.3 `screens`).
// Pure: no DOM, no I/O. The view never computes a state: an installed chart's state is the document's, a chart this
// machine cannot take says the reason the server wrote (`off`), a provider too big for it stays greyed (RFC 0018).
import { CHART_CATEGORIES, type ChartCategory } from "../../../../core/charts/chart";
import { parseBytes } from "../../../../core/platform/resources";
import { PROVIDERS } from "../../../../core/charts/needs";
import { NEED_TITLE } from "../../../../core/charts/plan";
import { planUid } from "../../../../core/charts/plan-uid";
import type { ReleaseRecord } from "../../../../core/charts/catalog";
import type { GuideScreens, InstallRow, QuestionScreen } from "../../../../core/onboarding/onboarding";
import type { HealthStatus, SyncStatus, SystemDocument, SystemRelease } from "../../../../core/system/document";
import type { Text } from "../model";
import type { Text as CoreText } from "../../../../core/steps/text";

/** A text of the chart or of the served quest, as the guide's format types it. */
const ct = (t: unknown) => t as CoreText;
import type { ListedChart } from "./system";

export { CHART_CATEGORIES, type ChartCategory };

// ------------------------------------------------------------------ the catalog

/** A chart added on this machine, as the catalog lists it on top: its state is the document's. */
export interface OnMac { id: string; title: Text; icon?: string; health: HealthStatus; sync: SyncStatus; repairedAt?: string }
/** What the card says under its sentence, in one grey line (a key of the library's words and its values). */
export interface CardLine { key: "off" | "signins" | "size" | "service" | "local"; text?: Text; n?: number; name?: string; bytes?: number }
export interface CatalogView {
  onMac: OnMac[];
  /** The one chart put forward: listed, not added, addable here, with a sentence on why. */
  suggested?: ListedChart;
  /** The categories some card has, in the format's order, each with its count (before the search). */
  categories: { id: ChartCategory; n: number }[];
  /** All cards (listed and not added) before the filter. */
  total: number;
  /** The cards shown: the filter and the search applied, the addable first, then the greyed, then those announced. */
  cards: ListedChart[];
}

const said = (t: Text, lang: string): string => (typeof t === "string" ? t : (lang.startsWith("fr") ? t?.fr ?? t?.en : t?.en) ?? "");
const norm = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
/** Whether a card can be added here: ready, not greyed by the machine, the server says it is installable. */
export const addable = (c: ListedChart): boolean => (c.status ?? "ready") === "ready" && !c.off && c.installable?.ok !== false;
const rank = (c: ListedChart) => (addable(c) ? 0 : c.status === "soon" ? 2 : 1);

/** The catalog as the page shows it, for a category (absent: all) and a search. */
export function catalogView(charts: readonly ListedChart[], doc: SystemDocument | null | undefined, o: { category?: string; query?: string; lang?: string } = {}): CatalogView {
  const lang = o.lang ?? "en";
  const byId = new Map(charts.map(c => [c.id, c]));
  const releases = doc?.releases ?? [];
  const added = new Set([...releases.map(r => r.chart), ...charts.filter(c => c.installed).map(c => c.id)]);
  const onMac = releases.filter(r => byId.get(r.chart)?.listed).map((r): OnMac => {
    const c = byId.get(r.chart)!;
    const repairedAt = lastRepair(r);
    return { id: r.chart, title: c.title ?? r.chart, ...(c.icon ? { icon: c.icon } : {}), health: r.health, sync: r.sync, ...(repairedAt ? { repairedAt } : {}) };
  });
  const listed = charts.filter(c => c.listed && !added.has(c.id));
  const suggested = listed.find(c => addable(c) && c.why);
  const categories = CHART_CATEGORIES.map(id => ({ id, n: listed.filter(c => c.categories?.includes(id)).length })).filter(x => x.n > 0);
  const q = norm(o.query?.trim() ?? "");
  const cards = listed
    .filter(c => !o.category || c.categories?.includes(o.category as ChartCategory))
    .filter(c => !q || [c.title, c.summary, c.why].some(t => t && norm(said(t, lang)).includes(q)))
    .map((c, i) => [c, i] as const)
    .sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1])
    .map(([c]) => c);
  return { onMac, ...(suggested ? { suggested } : {}), categories, total: listed.length, cards };
}

/** The last repair the guard made on one of a release's objects (an ISO date), if any. */
function lastRepair(r: SystemRelease): string | undefined {
  return r.objects.map(o => o.lastRepair).filter(l => l && l.result === "fixed").map(l => l!.at).sort().at(-1);
}

/** The grey line of a card: why not here, else what it connects, else what it takes of the disk, else where it goes online. */
export function cardLine(c: ListedChart): CardLine {
  if (c.off) return { key: "off", text: c.off };
  if (c.signins?.length) return { key: "signins", n: c.signins.length, name: c.signins[0].tool ?? c.signins[0].id };
  const disk = c.resources?.disk !== undefined ? parseBytes(c.resources.disk) : null;
  if (disk) return { key: "size", bytes: disk };
  const online = c.services?.find(s => s.required !== false);
  if (online) return { key: "service", name: online.name };
  return { key: "local" };
}

/** A size said the way a person reads it: "4 GB", "600 MB" (rounded). */
export function sizeWords(bytes: number, lang: string): string {
  // Charts declare sizes in binary units ("4Gi", "600Mi"): said back as written.
  const gb = bytes / 2 ** 30, fr = lang.startsWith("fr");
  if (gb >= 1) { const n = gb >= 10 ? Math.round(gb) : Math.round(gb * 10) / 10; return `${fr ? String(n).replace(".", ",") : n} ${fr ? "Go" : "GB"}`; }
  return `${Math.max(1, Math.round(bytes / 2 ** 20 / 10) * 10)} ${fr ? "Mo" : "MB"}`;
}

/** The sign-in steps a need's step brings with each of these providers once it is picked (`signin-<id>`). */
export function providerSigninSteps(providers: readonly string[]): string[] {
  return providers.flatMap(id => (PROVIDERS.find(x => x.id === id)?.signins ?? []).map(ps => `signin-${ps.id}`));
}

// ------------------------------------------------------------------ the guide that adds a chart

type ServedStep = { id: string; kind?: string; title?: Text; hint?: Text; choices?: unknown[]; inputs?: { default?: unknown; required?: boolean }[]; run?: { do?: string }; selector?: string };
type ServedGame = { game?: { branches?: { quests?: { uid: string; steps?: ServedStep[] }[] }[] } };

/**
 * The served install quest of a chart, or undefined: `core.<id>.install` for the machine scope and `default`,
 * `core.<space>.<id>.install` for an instance of another space (core/charts/plan-uid.ts, RFC 0020 §3).
 */
export function installQuestOf(game: unknown, id: string, space?: string): ServedStep[] | undefined {
  const uid = planUid(id, space);
  for (const b of (game as ServedGame)?.game?.branches ?? []) for (const q of b.quests ?? []) if (q.uid === uid) return q.steps ?? [];
  return undefined;
}

/**
 * The guide that adds `ids` (the charts it requires first, the chart last) as screens: one question per choice the
 * owner makes (a required value with choices, a need this machine leaves open), the other values answered with their
 * default and the needs already bound with their provider; then one list of what is installed, agreed to once (the charts
 * are passed as `shipped`: the Add button is their agreement), then the install. Undefined while a quest is not served.
 * `space`: the space the charts go to (absent: the machine scope or `default`), which names their quests; or, for
 * charts of both scopes (a chart of a space that requires one of the machine first), the space of each chart.
 */
export function chartGuideOf(game: unknown, ids: readonly string[], catalog: readonly ListedChart[], space?: string | ((id: string) => string | undefined)): unknown {
  const at = (id: string) => (typeof space === "function" ? space(id) : space);
  const beats = ids.map(id => ({ id, kind: "quest", quest: planUid(id, at(id)) }));
  const questions: QuestionScreen[] = [], install: InstallRow[] = [], answers: NonNullable<GuideScreens["answers"]> = [];
  for (const id of ids) {
    const steps = installQuestOf(game, id, at(id));
    if (!steps) return undefined;
    const c = catalog.find(x => x.id === id);
    const parts: string[] = [], signins: InstallRow[] = [];
    // A need asked: each provider it offers brings its own sign-ins, said only once that provider is picked (`when`):
    // the sign-in of an answer just given is not served yet, its line comes from the guide alone.
    const asked = new Map<string, string>(), said = new Set<string>();
    const signinRow = (stepId: string, title: Text, need?: string): InstallRow => {
      const p = need !== undefined ? PROVIDERS.find(x => x.signins.some(ps => `signin-${ps.id}` === stepId)) : undefined;
      const on = need !== undefined ? asked.get(need) : undefined;
      said.add(stepId);
      return { id: `${id}-${stepId}`, icon: "key", title: ct(title), steps: [`${id}/${stepId}`], asks: ct(title), minutes: 2, ...(p && on ? { when: { step: on, is: [p.id] } } : {}) };
    };
    for (const s of steps) {
      const ref = `${id}/${s.id}`;
      if (s.id.startsWith("need-")) {
        const b = c?.needs?.[s.id.slice(5)];
        // Asked: a choice the machine leaves open, or an optional need none of whose providers is connected yet
        // (unticked: "Not used" first; ticked, its provider's connection comes with it).
        const open = (s.choices?.length ?? 0) > 1 && (!b || b.status === "choose" || (b.status === "skip" && b.rule === 2));
        if (open) {
          questions.push({ id: `${id}-${s.id}`, title: ct(s.title ?? s.id), ...(s.hint ? { lead: ct(s.hint) } : {}), asks: [{ step: ref }] });
          asked.set(s.id.slice(5), ref);
          for (const ch of (s.choices ?? []) as { id: string }[]) for (const ps of PROVIDERS.find(x => x.id === ch.id)?.signins ?? []) {
            if (!steps.some(x => x.id === `signin-${ps.id}`)) signins.push(signinRow(`signin-${ps.id}`, ps.why, s.id.slice(5)));
          }
        } else if (b?.provider) answers.push({ step: ref, is: b.provider });
      } else if (s.id.startsWith("value-")) {
        const v = c?.values?.[s.id.slice(6)] as { label?: Text; why?: Text; default?: unknown; required?: boolean } | undefined;
        const input = s.inputs?.[0];
        const given = input?.default ?? v?.default;
        const optional = input?.required === false || v?.required === false;
        if (s.choices?.length && !optional) questions.push({ id: `${id}-${s.id}`, title: ct(v?.label ?? s.title ?? s.id), ...(v?.why ? { lead: ct(v.why) } : {}), asks: [{ step: ref }] });
        // A value with a default, or one the chart does not require (an on/off option too), is answered for the owner
        // (changed on its page).
        else if (optional) answers.push({ step: ref, is: String(given ?? "") });
        else if (given !== undefined && given !== null && given !== "") answers.push({ step: ref, is: String(given) });
        else questions.push({ id: `${id}-${s.id}`, title: ct(v?.label ?? s.title ?? s.id), asks: [{ step: ref }] });
      } else if (s.id.startsWith("signin-")) {
        if (said.has(s.id)) continue;
        signins.push(signinRow(s.id, s.title ?? { en: s.id, fr: s.id }, s.selector?.startsWith("need:") ? s.selector.slice(5) : undefined));
      } else if (s.kind === "action" || s.run) parts.push(ref);
    }
    const disk = c?.resources?.disk !== undefined ? parseBytes(c.resources.disk) : null;
    if (parts.length) install.push({ id, title: ct(c?.title ?? id), ...(c?.summary ? { why: ct(c.summary) } : {}), steps: parts, ...(disk ? { size: Math.round(disk / 1e6) } : {}) });
    install.push(...signins);
  }
  return { schema: "alta.onboarding/0.3", beats, screens: { questions, install, ...(answers.length ? { answers } : {}) } satisfies GuideScreens };
}

// ------------------------------------------------------------------ the page of a chart added

export interface DetailSetting {
  id: string; label: Text; value: Text;
  /** A need: its provider can be changed (a plan, then the owner's yes). */ need?: string;
  /** A value of the chart: changed with a new revision of its release (`valueOf`). */ valueId?: string;
}
export interface DetailLately { at: string; kind: "install" | "upgrade" | "change" | "rollback" | "repair"; version?: string; repair?: string; auto?: boolean }
export interface ChartDetail {
  id: string; title: Text; summary?: Text; icon?: string; version?: string; pinned?: boolean;
  /** The document's two axes for the release; absent when the document does not list it yet. */
  health?: HealthStatus; sync?: SyncStatus;
  settings: DetailSetting[];
  comesWith: { id: string; title: Text; health?: HealthStatus }[];
  lately: DetailLately[];
}

/** What the page of an added chart shows: its state, its settings as the release keeps them, what came with it, its history. */
export function chartDetailOf(c: ListedChart, doc: SystemDocument | null | undefined, history: readonly ReleaseRecord[] = [], catalog: readonly ListedChart[] = []): ChartDetail {
  const rel = doc?.releases.find(r => r.chart === c.id);
  const current = [...history].sort((a, b) => a.revision - b.revision).at(-1);
  const chosen = current?.values ?? {};
  const settings: DetailSetting[] = [];
  for (const [id, raw] of Object.entries(c.values ?? {})) {
    const v = raw as { kind?: string; label?: Text; default?: unknown; choices?: { id: string; label?: Text }[] };
    if (!v.label) continue;
    // A value filled from the owner's own settings (`from`) follows them: shown, changed where they are.
    const own = (v as { from?: unknown }).from === undefined;
    const x = chosen[id] ?? v.default;
    const ch = v.choices?.find(o => o.id === String(x));
    const value: Text = x === undefined || x === null || x === "" ? { en: "Not set", fr: "Non défini" }
      : ch?.label ?? (typeof x === "boolean" ? { en: x ? "On" : "Off", fr: x ? "Oui" : "Non" } : String(x));
    settings.push({ id, label: v.label, value, ...(own ? { valueId: id } : {}) });
  }
  for (const [need, b] of Object.entries(c.needs ?? {})) {
    const p = current?.bindings?.[need] ?? b.provider;
    // An optional need left out reads "Not used": ticking it is its change.
    if (p && p !== "none") settings.push({ id: `need:${need}`, label: NEED_TITLE[b.kind] ?? need, value: PROVIDERS.find(x => x.id === p)?.label ?? p, need });
    else if (b.optional && b.candidates?.length) settings.push({ id: `need:${need}`, label: NEED_TITLE[b.kind] ?? need, value: { en: "Not used", fr: "Non utilisé" }, need });
  }
  const byId = new Map(catalog.map(x => [x.id, x]));
  const comesWith = (c.comesWith ?? []).filter(r => r.id !== "alta-os").map(r => {
    const h = doc?.releases.find(x => x.chart === r.id)?.health;
    return { id: r.id, title: byId.get(r.id)?.title ?? r.id, ...(h ? { health: h } : {}) };
  });
  const lately: DetailLately[] = [
    ...history.map(h => {
      // A new revision with the same version is a settings change (a value or a provider), not an update.
      const before = history.find(x => x.revision === h.revision - 1);
      const kind: DetailLately["kind"] = h.reason === "upgrade" && before?.version === h.version ? "change"
        : h.reason === "change" || h.reason === "rollback" || h.reason === "upgrade" ? h.reason : "install";
      return { at: h.date, kind, version: h.version, ...(kind === "upgrade" && h.auto ? { auto: true } : {}) };
    }),
    ...(rel?.objects ?? []).flatMap(o => (o.lastRepair && o.lastRepair.result === "fixed" ? [{ at: o.lastRepair.at, kind: "repair" as const, repair: o.lastRepair.kind }] : [])),
  ].filter(l => l.at).sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 6);
  return {
    id: c.id, title: c.title ?? c.id, ...(c.summary ? { summary: c.summary } : {}), ...(c.icon ? { icon: c.icon } : {}),
    ...(rel?.version ?? c.installed ? { version: rel?.version ?? c.installed } : {}), ...(rel?.pinned ? { pinned: true } : {}),
    ...(rel ? { health: rel.health, sync: rel.sync } : {}), settings, comesWith, lately,
  };
}

/** One value of an added chart, as its page changes it: how it is asked and what the release holds now. */
export interface ValueEdit {
  id: string; kind: "choice" | "boolean" | "text" | "number"; label: Text; hint?: Text;
  choices?: { id: string; label: Text; hint?: Text; recommended?: boolean }[];
  now: string; required: boolean; pattern?: string;
  /** All the values of the release: the new revision keeps them, with this one changed. */
  kept: Record<string, unknown>;
}
/** The value `id` of a chart as its release holds it (its last revision), or undefined when the chart has no such value. */
export function valueEditOf(c: ListedChart, id: string, history: readonly ReleaseRecord[] = []): ValueEdit | undefined {
  const v = (c.values ?? {})[id] as { kind?: string; label?: Text; hint?: Text; default?: unknown; required?: boolean; pattern?: string; from?: unknown; choices?: { id: string; label?: Text; hint?: Text; recommended?: boolean }[] } | undefined;
  if (!v?.label || v.from !== undefined) return undefined;
  const current = [...history].sort((a, b) => a.revision - b.revision).at(-1);
  const kept = { ...(current?.values ?? {}) };
  const x = kept[id] ?? v.default;
  const kind = (["choice", "boolean", "number"].includes(v.kind ?? "") ? v.kind : "text") as ValueEdit["kind"];
  return {
    id, kind, label: v.label, ...(v.hint ? { hint: v.hint } : {}),
    ...(kind === "choice" ? { choices: (v.choices ?? []).map(o => ({ id: o.id, label: o.label ?? o.id, ...(o.hint ? { hint: o.hint } : {}), ...(o.recommended ? { recommended: true } : {}) })) } : {}),
    now: x === undefined || x === null ? "" : String(x), required: v.required !== false, ...(v.pattern ? { pattern: v.pattern } : {}), kept,
  };
}
/** The values of the new revision: those kept, with `id` set to what the page holds (a boolean or a number as such). */
export function valuesWith(e: ValueEdit, picked: string): Record<string, unknown> {
  const x = e.kind === "boolean" ? picked === "true" : e.kind === "number" ? Number(picked) : picked;
  return { ...e.kept, [e.id]: x };
}
