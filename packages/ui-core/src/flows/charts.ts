// The Charts view: what the agent can do next (the catalog of GET /api/charts, RFC 0019), what each chart added does on
// this machine (the system state document alta.system/1), and the guide that adds one (alta-onboarding 0.3 `screens`).
// Pure: no DOM, no I/O. The view never computes a state: an installed chart's state is the document's, a chart this
// machine cannot take says the reason the server wrote (`off`), a provider too big for it stays greyed (RFC 0018).
import { CHART_CATEGORIES, type ChartCategory } from "../../../../core/charts/chart";
import { parseBytes } from "../../../../core/platform/resources";
import { PROVIDERS } from "../../../../core/charts/needs";
import { needTitle } from "../../../../core/charts/plan";
import { valueUsed, withDefaults, type Value } from "../../../../core/charts/values";
import { planUid } from "../../../../core/charts/plan-uid";
import { checkKey, type Check } from "../../../../core/steps/checks";
import type { ReleaseRecord } from "../../../../core/charts/catalog";
import type { GuideScreens, InstallRow, QuestionScreen, ScreenAsk } from "../../../../core/onboarding/onboarding";
import type { HealthStatus, SyncStatus, SystemDocument, SystemRelease } from "../../../../core/system/document";
import type { Text } from "../model";
import type { Text as CoreText } from "../../../../core/steps/text";

/** A text of the chart or of the served quest, as the guide's format types it. */
const ct = (t: unknown) => t as CoreText;
import type { ListedChart } from "./system";
import type { QuestStepLike } from "./chain";
import { heldAccount } from "./held";

export { CHART_CATEGORIES, type ChartCategory };

// ------------------------------------------------------------------ the catalog

/** A chart added on this machine, as the catalog lists it on top: its state is the document's. */
export interface OnMac { id: string; title: Text; icon?: string; health: HealthStatus; sync: SyncStatus; repairedAt?: string }
/** What the card says under its sentence, in one grey line (a key of the library's words and its values). */
export interface CardLine { key: "off" | "signins" | "size" | "service" | "local"; text?: Text; n?: number; name?: string; bytes?: number }
/** The tabs of the catalog: what can be added, what is added here, what has a newer version (RFC 0031 §7). */
export const CATALOG_TABS = ["discover", "added", "updates"] as const;
export type CatalogTab = (typeof CATALOG_TABS)[number];
/** One thing a card's "Uses" line names: its words (a provider's or a connector chart's name, else the need's kind), connected here or not. */
export interface UseChip { key: string; name: Text; connected: boolean; optional?: true }
export interface CatalogView {
  /** The tab shown, and how many charts each of the two others has. */
  tab: CatalogTab;
  counts: { added: number; updates: number };
  onMac: OnMac[];
  /** The one chart put forward: listed, not added, addable here, with a sentence on why. */
  suggested?: ListedChart;
  /** The categories some card of the tab has, in the format's order, each with its count (before the search). */
  categories: { id: ChartCategory; n: number }[];
  /** All cards of the tab before the filter (Discover: listed and not added; Added: every chart installed here; Updates: added with a newer version, connectors included). */
  total: number;
  /** The cards shown: the filter and the search applied, the addable first, then the greyed, then those announced. */
  cards: ListedChart[];
}

const said = (t: Text, lang: string): string => (typeof t === "string" ? t : (lang.startsWith("fr") ? t?.fr ?? t?.en : t?.en) ?? "");
const norm = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
/** Whether a card can be added here: ready, not greyed by the machine, the server says it is installable. */
export const addable = (c: ListedChart): boolean => (c.status ?? "ready") === "ready" && !c.off && c.installable?.ok !== false;
const rank = (c: ListedChart) => (addable(c) ? 0 : c.status === "soon" ? 2 : 1);

/** The catalog as the page shows it, for a tab (absent: Discover), a category (absent: all) and a search. */
export function catalogView(charts: readonly ListedChart[], doc: SystemDocument | null | undefined, o: { tab?: CatalogTab; category?: string; query?: string; lang?: string } = {}): CatalogView {
  const lang = o.lang ?? "en";
  const tab: CatalogTab = o.tab && (CATALOG_TABS as readonly string[]).includes(o.tab) ? o.tab : "discover";
  const byId = new Map(charts.map(c => [c.id, c]));
  const releases = doc?.releases ?? [];
  const added = new Set([...releases.map(r => r.chart), ...charts.filter(c => c.installed).map(c => c.id)]);
  const onMac = releases.filter(r => byId.has(r.chart) && !byId.get(r.chart)!.connects).map((r): OnMac => {
    const c = byId.get(r.chart)!;
    const repairedAt = lastRepair(r);
    return { id: r.chart, title: c.title ?? r.chart, ...(c.icon ? { icon: c.icon } : {}), health: r.health, sync: r.sync, ...(repairedAt ? { repairedAt } : {}) };
  });
  const listed = charts.filter(c => c.listed && !added.has(c.id));
  // Added: every chart installed on this machine, whether the store lists it or not (a module the system chart brought,
  // the system chart itself): what the owner can open, update or uninstall. A connector is set up with the machine's
  // connections (System), never a card (RFC 0031 §1).
  const mine = charts.filter(c => added.has(c.id) && !c.connects);
  // Updates: a connector too, since nothing else lists its newer version.
  const due = charts.filter(c => added.has(c.id) && c.update);
  const base = tab === "added" ? mine : tab === "updates" ? due : listed;
  const suggested = tab === "discover" ? listed.find(c => addable(c) && c.why) : undefined;
  const categories = CHART_CATEGORIES.map(id => ({ id, n: base.filter(c => c.categories?.includes(id)).length })).filter(x => x.n > 0);
  const q = norm(o.query?.trim() ?? "");
  const cards = base
    .filter(c => !o.category || c.categories?.includes(o.category as ChartCategory))
    .filter(c => !q || [c.title, c.summary, c.why].some(t => t && norm(said(t, lang)).includes(q)))
    .map((c, i) => [c, i] as const)
    .sort((a, b) => (tab === "discover" ? rank(a[0]) - rank(b[0]) : 0) || a[1] - b[1])
    .map(([c]) => c);
  return { tab, counts: { added: mine.length, updates: due.length }, onMac, ...(suggested ? { suggested } : {}), categories, total: base.length, cards };
}

/** A need without a provider here, in a chip: its kind in two words. */
const KIND_CHIP: Readonly<Record<string, Text>> = {
  mind: { en: "A mind", fr: "Un esprit" }, channel: { en: "A channel", fr: "Un canal" }, browser: { en: "A browser", fr: "Un navigateur" },
  embeddings: { en: "Memory search", fr: "Recherche en mémoire" }, rerank: { en: "Search ranking", fr: "Classement des résultats" }, database: { en: "A database", fr: "Une base de données" },
  speech: { en: "A voice", fr: "Une voix" }, transcription: { en: "Transcription", fr: "Transcription" },
};

/**
 * A card's "Uses" line (RFC 0031 §7), from the listing's `uses`: a need named by the provider it goes with here, else
 * by its kind; a connector by its chart's title. Each is connected here or not, as the server said.
 */
export function useChips(c: ListedChart, catalog: readonly ListedChart[] = []): UseChip[] {
  const seen = new Set<string>();
  return (c.uses ?? []).flatMap((u): UseChip[] => {
    const key = "need" in u ? (u.provider ? `provider:${u.provider}` : `kind:${u.kind}`) : `chart:${u.chart}`;
    if (seen.has(key)) return [];
    seen.add(key);
    const name: Text = "need" in u
      ? ((u.provider ? PROVIDERS.find(p => p.id === u.provider)?.label : undefined) ?? KIND_CHIP[u.kind] ?? u.kind) as Text
      : ((catalog.find(x => x.id === u.chart)?.title as Text | undefined) ?? u.chart);
    return [{ key, name, connected: u.connected, ...(u.optional ? { optional: true as const } : {}) }];
  });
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
  const online = c.services?.find(s => s.required !== false && !s.when);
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

/** A model reference as a person reads it: "anthropic/claude-opus-5-5" is Claude Opus 5.5; any other, its own name. */
export function modelWords(ref: string): string {
  const id = ref.slice(ref.indexOf("/") + 1), claude = /^claude-([a-z]+)-(\d+)(?:-(\d{1,2}))?(?:-\d{8})?$/.exec(id);
  if (claude) return `Claude ${claude[1][0].toUpperCase()}${claude[1].slice(1)} ${claude[2]}${claude[3] ? `.${claude[3]}` : ""}`;
  return id.replace(/^gpt-/, "GPT-");
}

/**
 * What a chart uses, as the drawer that adds it says it before its one agreement (RFC 0031 §7): each need under its
 * need step's title, with the provider it goes with here, and each connector it requires; `connected` as the server
 * said it, `ask` the need step a question of the guide asks (the drawer goes back to it to change the provider),
 * `connectedWith` the providers of the need's kind connected on this machine (an answer changed is said connected or not).
 * What the machine's main agent does itself (`main`), it does with its own model: said first, by its name (`agent`).
 */
export interface SetupUse { key: string; title: Text; provider?: string; connected: boolean; optional?: true; ask?: string; connectedWith?: string[]; /** Said in place of the provider: the main agent and its model. */ named?: string; /** Used only with this answer of the guide. */ when?: { step: string; is: string[] } }
export function setupUses(c: ListedChart, catalog: readonly ListedChart[] = [], doc?: SystemDocument | null, agent: { name?: string; model?: string } = {}): SetupUse[] {
  // A connection whose proof fails (health degraded or missing) is not said connected: its sign-in is asked again.
  const broken = new Set((doc?.connections ?? []).filter(x => x.provider && (x.health === "degraded" || x.health === "missing")).map(x => x.provider!));
  const on = (doc?.connections ?? []).filter(x => x.status === "connected" && x.provider && !broken.has(x.provider)).map(x => x.provider!);
  const main: SetupUse[] = c.main && agent.name ? [{ key: "main", title: { en: "Prepared by", fr: "Préparé par" }, named: [agent.name, ...(agent.model ? [modelWords(agent.model)] : [])].join(" · "), connected: true }] : [];
  return [...main, ...(c.uses ?? []).map((u): SetupUse => "need" in u
    ? { key: `need:${u.need}`, title: needTitle(Object.fromEntries((c.uses ?? []).flatMap(x => ("need" in x ? [[x.need, { kind: x.kind }]] : []))), u.need) as Text, ...(u.provider ? { provider: u.provider } : {}), connected: u.connected && !(u.provider && broken.has(u.provider)), ...(u.optional ? { optional: true as const } : {}),
        ask: `${c.id}/need-${u.need}`, connectedWith: on.filter(p => PROVIDERS.find(x => x.id === p)?.kind === u.kind) }
    : { key: `chart:${u.chart}`, title: (catalog.find(x => x.id === u.chart)?.title as Text | undefined) ?? u.chart, connected: u.connected, ...(u.optional ? { optional: true as const } : {}), ...(u.when ? { when: { step: `${c.id}/value-${u.when.value}`, is: u.when.is } } : {}) })];
}

type ServedStep = { id: string; kind?: string; title?: Text; hint?: Text; choices?: unknown[]; inputs?: { default?: unknown; required?: boolean; kind?: string; label?: { en: string; fr: string } }[]; run?: { do?: string }; selector?: string; optional?: boolean; check?: unknown };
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
 * The charts `chart` requires for one answer of a question it asks (`requires.charts[].when`) and that are not installed,
 * each after the charts it requires itself: those come with the same answer (the briefs sent by email bring Google), or
 * with every answer that asks for them. One the chart requires whatever the answer is not listed.
 * An answer given without asking (a value the chart does not require) asks for nothing here: the plan served says it.
 */
export function answeredRequires(catalog: readonly ListedChart[], chart: string): { id: string; when: { value: string; is: string[] } }[] {
  const row = (id: string) => catalog.find(x => x.id === id);
  const c = row(chart);
  // What a chart requires in any case, not installed yet, the deepest first.
  const under = (id: string, seen: readonly string[] = []): string[] => (row(id)?.comesWith ?? []).flatMap(r =>
    r.when || r.optional || seen.includes(r.id) || !row(r.id) || row(r.id)!.installed ? [] : [...under(r.id, [...seen, id]), r.id]);
  const always = new Set(under(chart));
  const out: { id: string; when: { value: string; is: string[] } }[] = [];
  for (const r of c?.comesWith ?? []) {
    const v = r.when && (c?.values?.[r.when.value] as { kind?: string; required?: boolean } | undefined);
    if (!r.when || r.optional || v?.kind !== "choice" || v.required === false || row(r.id)?.installed) continue;
    for (const id of [...under(r.id), r.id]) {
      if (always.has(id)) continue;
      const had = out.find(x => x.id === id);
      if (!had) out.push({ id, when: { value: r.when.value, is: [...r.when.is] } });
      else if (had.when.value === r.when.value) had.when.is = [...new Set([...had.when.is, ...r.when.is])];
    }
  }
  return out;
}

/**
 * The steps with the questions on the chart's values in the order the chart declares them, one asked for an answer of
 * another right after that one at the soonest: its author decides what is asked first. The other steps keep their place.
 */
function inOrder(steps: readonly ServedStep[], values: Record<string, unknown> = {}): ServedStep[] {
  const at: string[] = [];
  const place = (id: string, seen: string[] = []) => {
    if (at.includes(id) || seen.includes(id) || !Object.hasOwn(values, id)) return;
    const on = (values[id] as { when?: { value: string } }).when?.value;
    if (on) place(on, [...seen, id]);
    at.push(id);
  };
  Object.keys(values).forEach(id => place(id));
  const rank = (s: ServedStep) => (s.id.startsWith("value-") ? at.indexOf(s.id.slice(6)) : -1), asked = steps.filter(s => rank(s) >= 0).sort((a, b) => rank(a) - rank(b));
  return steps.map(s => (rank(s) >= 0 ? asked.shift()! : s));
}

/** What a chart puts on the disk, in megabytes; 0 when it does not say. */
const megabytes = (c?: ListedChart): number => Math.round((c?.resources?.disk !== undefined ? parseBytes(c.resources.disk) ?? 0 : 0) / 1e6);

/** What the place of an agent on Telegram asks of the person: only they can make the group. */
const TELEGRAM_GROUP = {
  title: { en: "The Telegram group of the agents", fr: "Le groupe Telegram des agents" },
  asks: { en: "The Telegram group with the bot, when there is none yet", fr: "Le groupe Telegram avec le bot, s’il n’existe pas encore" },
};

/** Where to talk with the agents of a chart added: each one's own place on its channel (steps `place-<agent>`), made or not. */
export function placesOf(game: unknown, id: string, space?: string): { step: string; title: Text; hint: Text; done: boolean }[] {
  const results = (game as { checks?: Record<string, { status?: string }> })?.checks ?? {};
  return (installQuestOf(game, id, space) ?? []).flatMap(s => (/^place-/.test(s.id) && s.title && s.hint
    ? [{ step: s.id, title: ct(s.title), hint: ct(s.hint), done: !!s.check && results[checkKey(s.check as Check)]?.status === "pass" }] : []));
}

/**
 * The guide that adds `ids` (the charts it requires first, the chart last) as screens: one question per choice the
 * owner makes (a required value with choices, a need this machine leaves open), the other values answered with their
 * default and the needs already bound with their provider; then one list of what is installed, agreed to once (the charts
 * are passed as `shipped`: the Add button is their agreement), then the install. Undefined while a quest is not served.
 * `space`: the space the charts go to (absent: the machine scope or `default`), which names their quests; or, for
 * charts of both scopes (a chart of a space that requires one of the machine first), the space of each chart. A chart
 * of `ids` the last one requires for one answer only (`requires.charts[].when`) is asked and installed with that answer
 * alone (`screens.beats`), its own questions after the others; the account both connect is asked once, as the last one's.
 */
export function chartGuideOf(game: unknown, ids: readonly string[], catalog: readonly ListedChart[], space?: string | ((id: string) => string | undefined)): unknown {
  const last = ids[ids.length - 1], answered = new Map(answeredRequires(catalog, last).map(r => [r.id, { step: `${last}/value-${r.when.value}`, is: r.when.is }]));
  const at = (id: string) => (typeof space === "function" ? space(id) : space);
  const beats = ids.map(id => ({ id, kind: "quest", quest: planUid(id, at(id)) }));
  const mine: QuestionScreen[] = [], brought: QuestionScreen[] = [], install: InstallRow[] = [], accounts = new Map<InstallRow, string>(), proofs = new Map<InstallRow, { type: string; service: unknown; scope?: unknown }>(), answers: NonNullable<GuideScreens["answers"]> = [];
  // An account already connected on this machine is listed too: its step shows it, to be kept or changed (./held.ts).
  // Only a proven sign-in that is nobody's account (the machine's own Postgres) asks nothing.
  const results = ((game as { checks?: Record<string, { status?: string }> })?.checks) ?? {};
  const holds = (s: { check?: unknown }) => !!s.check && results[checkKey(s.check as Check)]?.status === "pass";
  const quiet = (s: Pick<QuestStepLike, "run" | "check">) => holds(s) && !heldAccount(s);
  for (const id of ids) {
    const served = installQuestOf(game, id, at(id));
    if (!served) return undefined;
    const c = catalog.find(x => x.id === id), steps = inOrder(served, c?.values as Record<string, unknown> | undefined), questions = answered.has(id) ? brought : mine;
    const parts: string[] = [], keys: { en: string; fr: string }[] = [], signins: InstallRow[] = [], places: InstallRow[] = [];
    // A need asked: each provider it offers brings its own sign-ins, said only once that provider is picked (`when`):
    // the sign-in of an answer just given is not served yet, its line comes from the guide alone.
    const asked = new Map<string, string>(), said = new Set<string>();
    // What an answer of a question downloads, said on that answer: the size of the chart it brings.
    const downloads = (value: string): ScreenAsk["downloads"] => {
      const out = (c?.comesWith ?? []).flatMap(r => {
        const with_ = r.when?.value === value ? catalog.find(x => x.id === r.id) : undefined, mb = megabytes(with_);
        return mb ? r.when!.is.map(choice => ({ choice, mb, ...(with_!.installed || with_!.downloaded ? { here: true as const } : {}) })) : [];
      });
      return out.length ? out : undefined;
    };
    // The groups asked (`groups[].ask`): one screen each, in the place of its first value.
    const groupOf = (value: string) => c?.groups?.find(g => g.ask && g.values.includes(value)), done = new Set<string>();
    const askOf = (value: string): ScreenAsk => {
      const v = c?.values?.[value] as { when?: { value: string; is: unknown[] }; ideas?: unknown } | undefined, d = downloads(value);
      return { step: `${id}/value-${value}`, ...(v?.when ? { when: { step: `${id}/value-${v.when.value}`, is: v.when.is.map(String) } } : {}), ...(d ? { downloads: d } : {}), ...(v?.ideas ? { machineIdeas: true as const } : {}) };
    };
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
            if (quiet({ run: { do: ps.use }, check: ps.proof as QuestStepLike["check"] })) continue;
            if (!steps.some(x => x.id === `signin-${ps.id}`)) signins.push(signinRow(`signin-${ps.id}`, ps.why, s.id.slice(5)));
          }
        } else if (b?.provider) answers.push({ step: ref, is: b.provider });
      } else if (s.id.startsWith("value-")) {
        const v = c?.values?.[s.id.slice(6)] as { label?: Text; why?: Text; default?: unknown; required?: boolean; when?: { value: string; is: unknown[] } } | undefined;
        const input = s.inputs?.[0];
        const given = input?.default ?? v?.default;
        const optional = input?.required === false || v?.required === false;
        // Asked for one answer of another question only (`values.<id>.when`).
        const when = v?.when ? { when: { step: `${id}/value-${v.when.value}`, is: v.when.is.map(String) } } : {};
        const group = groupOf(s.id.slice(6));
        if (group) {
          if (done.has(group.id)) continue;
          done.add(group.id);
          questions.push({ id: `${id}-${group.id}`, title: ct(group.title), ...(group.lead ? { lead: ct(group.lead) } : {}), asks: group.values.filter(x => steps.some(y => y.id === `value-${x}`)).map(askOf) });
        } else if (s.choices?.length && !optional) { const d = downloads(s.id.slice(6)); questions.push({ id: `${id}-${s.id}`, ...when, title: ct(v?.label ?? s.title ?? s.id), ...(v?.why ? { lead: ct(v.why) } : {}), asks: [{ step: ref, ...(d ? { downloads: d } : {}) }] }); }
        // A value with a default, or one the chart does not require (an on/off option too), is answered for the owner
        // (changed on its page).
        else if (optional) answers.push({ step: ref, is: String(given ?? "") });
        else if (given !== undefined && given !== null && given !== "" && !c?.ask?.includes(s.id.slice(6))) answers.push({ step: ref, is: String(given) });
        else questions.push({ id: `${id}-${s.id}`, ...when, title: ct(v?.label ?? s.title ?? s.id), asks: [askOf(s.id.slice(6))] });
      } else if (s.id.startsWith("signin-")) {
        if (said.has(s.id) || quiet(s as QuestStepLike)) continue;
        const row = signinRow(s.id, s.title ?? { en: s.id, fr: s.id }, s.selector?.startsWith("need:") ? s.selector.slice(5) : undefined);
        // An optional sign-in of the chart (alta-chart §5): an option of the install, unticked; ticked, it is done there.
        // Ticked when the account is already there: the chart would use it, so it is confirmed.
        const shown = s.optional ? { ...row, optional: { on: holds(s) } } : row;
        if (s.check && s.run?.do && !s.optional) accounts.set(shown, `${s.run.do} ${checkKey(s.check as Check)}`);
        if ((s.check as Check | undefined)?.type === "account" && !s.optional) proofs.set(shown, { type: "account", service: (s.check as { service?: unknown }).service, scope: (s.check as { scope?: unknown }).scope });
        signins.push(shown);
      } else if (s.kind === "action" || s.run) {
        parts.push(ref);
        // A place in a Telegram group is waited for in Telegram: the group is made there by hand, once.
        const need = /^place-/.test(s.id) && s.selector?.startsWith("need:") ? s.selector.slice(5) : undefined, on = need && asked.get(need);
        const offered = on ? ((steps.find(x => x.id === `need-${need}`)?.choices ?? []) as { id: string }[]).map(x => x.id) : [(s.check as { id?: string } | undefined)?.id];
        if (need && offered.includes("telegram") && !holds(s)) places.push({ id: `${id}-${s.id}`, icon: "telegram", title: TELEGRAM_GROUP.title, asks: TELEGRAM_GROUP.asks, steps: [ref], ...(on ? { when: { step: on, is: ["telegram"] } } : {}) });
        // A key typed at a step of the install (an MCP server's): said before, with what will be asked.
        if (!holds(s)) for (const x of s.inputs ?? []) if (x.kind === "secret" && x.label) keys.push(x.label);
      }
    }
    // A sign-in another answer to a question brings (a channel picked for the audio): its step is served once that
    // answer is given, its line comes from the guide alone until then, as a provider's.
    for (const x of c?.signins ?? []) {
      const by = x.when && `${id}/value-${x.when.value}`;
      if (x.title && by && !steps.some(s => s.id === `signin-${x.id}`) && questions.some(q => q.asks.some(a => a.step === by))) signins.push(signinRow(`signin-${x.id}`, x.title));
    }
    const size = c?.downloaded ? 0 : megabytes(c);
    if (parts.length) install.push({ id, title: ct(c?.title ?? id), ...(c?.summary ? { why: ct(c.summary) } : {}), ...(keys.length ? { asks: { en: keys.map(x => x.en).join(", "), fr: keys.map(x => x.fr).join(", ") } } : {}), steps: parts, ...(size ? { size } : {}) });
    install.push(...places);
    // One an answer brings (its `when`) comes right after that question, when it is asked.
    install.push(...signins.map(r => {
      const by = r.when ? undefined : c?.signins?.find(x => r.id === `${id}-signin-${x.id}`)?.when, on = by && `${id}/value-${by.value}`;
      const w = on && questions.some(q => q.asks.some(a => a.step === on)) ? { step: on, is: by.is } : r.when ? undefined : answered.get(id);
      if (!w) return r;
      const out = { ...r, when: w }, account = accounts.get(r), proof = proofs.get(r);
      if (account) accounts.set(out, account);
      if (proof) proofs.set(out, proof);
      return out;
    }));
  }
  // The same account asked by the chart and by one it requires for the same answer: the chart's own line asks it.
  const own = install.filter(r => r.steps[0].startsWith(`${last}/`));
  // Connecting an account with one more right (sending from it) connects it: the line that asks for the account alone goes.
  const within = (r: InstallRow) => {
    const a = proofs.get(r);
    return !!a && a.scope === undefined && install.some(o => {
      const b = proofs.get(o);
      return o !== r && !!b && b.scope !== undefined && b.type === a.type && b.service === a.service && JSON.stringify(o.when) === JSON.stringify(r.when);
    });
  };
  const twice = (r: InstallRow) => within(r) || !!accounts.get(r) && answered.has(r.steps[0].split("/")[0])
    && own.some(o => accounts.get(o) === accounts.get(r) && JSON.stringify(o.when) === JSON.stringify(r.when));
  // What a chart brought by an answer asks comes right after the question of that answer.
  const questions = mine.flatMap(q => [q, ...brought.filter(b => q.asks.some(a => a.step === answered.get(b.asks[0].step.split("/")[0])?.step))]);
  questions.push(...brought.filter(b => !questions.includes(b)));
  const only = ids.flatMap(id => (answered.has(id) ? [{ id, when: answered.get(id)! }] : []));
  return { schema: "alta.onboarding/0.3", beats, screens: { questions, install: install.filter(r => !twice(r)), ...(answers.length ? { answers } : {}), ...(only.length ? { beats: only } : {}) } satisfies GuideScreens };
}

// ------------------------------------------------------------------ the page of a chart added

export interface DetailSetting {
  id: string; label: Text; value: Text;
  /** A need: its provider can be changed (a plan, then the owner's yes). */ need?: string;
  /** A value of the chart: changed with a new revision of its release (`valueOf`). */ valueId?: string;
  /** The group of the value (RFC 0055), its title over it; `advanced`: kept apart, closed. */ group?: { id: string; title: Text; advanced?: true };
}
export interface DetailLately { at: string; kind: "install" | "upgrade" | "change" | "rollback" | "repair"; version?: string; repair?: string; auto?: boolean }
export interface ChartDetail {
  id: string; title: Text; summary?: Text; icon?: string; version?: string; pinned?: boolean;
  /** The document's two axes for the release; absent when the document does not list it yet. */
  health?: HealthStatus; sync?: SyncStatus;
  settings: DetailSetting[];
  comesWith: { id: string; title: Text; health?: HealthStatus }[];
  lately: DetailLately[];
  /** The steps of its new revision run now. */
  driven?: boolean;
  /** A newer version in the catalog, and how it comes (CatalogChart `update`). */
  update?: { version: string; how: "due" | "asks" | "pinned" | "left" };
}

/** What the page of an added chart shows: its state, its settings as the release keeps them, what came with it, its history. */
export function chartDetailOf(c: ListedChart, doc: SystemDocument | null | undefined, history: readonly ReleaseRecord[] = [], catalog: readonly ListedChart[] = []): ChartDetail {
  const rel = doc?.releases.find(r => r.chart === c.id);
  const current = [...history].sort((a, b) => a.revision - b.revision).at(-1);
  const chosen = current?.values ?? {};
  const settings: DetailSetting[] = [];
  // The release's answers, the defaults filled: a value another answer leaves out (`when`) has no line.
  const values = c.values as Record<string, Value> | undefined, filled = withDefaults(values, chosen);
  for (const [id, raw] of Object.entries(c.values ?? {})) {
    const v = raw as { kind?: string; label?: Text; default?: unknown; choices?: { id: string; label?: Text }[] };
    if (!v.label || !valueUsed(values?.[id], filled)) continue;
    // A value filled from the owner's own settings (`from`) follows them: shown, changed where they are.
    const own = (v as { from?: unknown }).from === undefined;
    const x = filled[id];
    const ch = v.choices?.find(o => o.id === String(x));
    const value: Text = x === undefined || x === null || x === "" ? { en: "Not set", fr: "Non défini" }
      : ch?.label ?? c.valueNames?.[id] ?? (typeof x === "boolean" ? { en: x ? "On" : "Off", fr: x ? "Oui" : "Non" } : String(x));
    const g = c.groups?.find(g => g.values.includes(id));
    settings.push({ id, label: v.label, value, ...(own ? { valueId: id } : {}), ...(g ? { group: { id: g.id, title: g.title, ...(g.advanced ? { advanced: true as const } : {}) } } : {}) });
  }
  for (const [need, b] of Object.entries(c.needs ?? {})) {
    const p = current?.bindings?.[need] ?? b.provider;
    // An optional need left out reads "Not used": ticking it is its change.
    if (p && p !== "none") settings.push({ id: `need:${need}`, label: needTitle(c.needs ?? {}, need), value: PROVIDERS.find(x => x.id === p)?.label ?? p, need });
    else if (b.optional && b.candidates?.length) settings.push({ id: `need:${need}`, label: needTitle(c.needs ?? {}, need), value: { en: "Not used", fr: "Non utilisé" }, need });
  }
  const byId = new Map(catalog.map(x => [x.id, x]));
  // What an answer brings (`when`) comes with the chart while the release keeps that answer.
  const now = (id: string) => (valueUsed(values?.[id], filled) ? String(filled[id] ?? "") : "");
  const comesWith = (c.comesWith ?? []).filter(r => r.id !== "alta-os" && (!r.when || r.when.is.includes(now(r.when.value)))).map(r => {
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
    ...(c.driven ? { driven: true } : {}),
    ...(c.update ? { update: { version: c.version, how: c.update } } : {}),
  };
}

/** One value of an added chart, as its page changes it: how it is asked and what the release holds now. */
export interface ValueEdit {
  id: string; kind: "choice" | "boolean" | "text" | "time" | "number"; label: Text; hint?: Text;
  choices?: { id: string; label: Text; hint?: Text; recommended?: boolean }[];
  now: string; required: boolean; pattern?: string;
  /** Names of the machine are proposed under the field (`values.<id>.ideas`, RFC 0060). */ machineIdeas?: true;
  /** All the values of the release: the new revision keeps them, with this one changed. */
  kept: Record<string, unknown>;
}
/** The value `id` of a chart as its release holds it (its last revision), or undefined when the chart has no such value. */
export function valueEditOf(c: ListedChart, id: string, history: readonly ReleaseRecord[] = []): ValueEdit | undefined {
  const v = (c.values ?? {})[id] as { kind?: string; label?: Text; hint?: Text; default?: unknown; required?: boolean; pattern?: string; from?: unknown; ideas?: unknown; choices?: { id: string; label?: Text; hint?: Text; recommended?: boolean }[] } | undefined;
  if (!v?.label || v.from !== undefined) return undefined;
  const current = [...history].sort((a, b) => a.revision - b.revision).at(-1);
  const kept = { ...(current?.values ?? {}) };
  // Not answered yet: what the chart runs with.
  const { when: _, ...alone } = v as unknown as Value;
  const x = withDefaults({ [id]: alone as Value }, kept)[id];
  const kind = (["choice", "boolean", "time", "number"].includes(v.kind ?? "") ? v.kind : "text") as ValueEdit["kind"];
  return {
    id, kind, label: v.label, ...(v.hint ? { hint: v.hint } : {}),
    ...(kind === "choice" ? { choices: (v.choices ?? []).map(o => ({ id: o.id, label: o.label ?? o.id, ...(o.hint ? { hint: o.hint } : {}), ...(o.recommended ? { recommended: true } : {}) })) } : {}),
    now: x === undefined || x === null ? "" : String(x), required: v.required !== false, ...(v.pattern ? { pattern: v.pattern } : {}), ...(v.ideas ? { machineIdeas: true as const } : {}), kept,
  };
}
/** The values of the new revision: those kept, with `id` set to what the page holds (a boolean or a number as such). */
export function valuesWith(e: ValueEdit, picked: string): Record<string, unknown> {
  const x = e.kind === "boolean" ? picked === "true" : e.kind === "number" ? Number(picked) : picked;
  return { ...e.kept, [e.id]: x };
}
