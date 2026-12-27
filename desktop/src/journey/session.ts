// The session of the page: the client of Alta OS's server (or the demo's), and the guide the page follows.
//
// The server gives the page its token once, in the address (`?t=…`, as the game's page gets it); it is kept for this
// tab only and taken out of the address bar. Without a token (vite dev, the built page opened alone) the page plays
// the demo: nothing talks to a server. Everything else (reading the journey, proving a step, keeping answers) is the
// library's: <alta-journey> over `journeyClient`.
import { createAltaClient, providerSigninSteps, type AltaClient, type SystemDocument, type SystemSource } from "@altasystem/ui-core";
import { planUid } from "@alta/core/charts/plan-uid";
import file from "../../setup/journey.json";

/** The guide of the Setup screen (alta.onboarding/0.3). */
export const JOURNEY: unknown = file;
/**
 * The charts Alta OS ships and its Setup installs: installing the app is the agreement to them, so the Setup does not
 * open on the list of what each asks for. A chart installed from System keeps that list (chartGuide, installGuide).
 */
export const SHIPPED: readonly string[] = ["alta-os", "flows-inngest", "core-agents", "local-transcription", "memory-upkeep"];

/**
 * The guide of one chart's install (System's "See the plan"): one beat over its generated install quest, which the
 * server serves for any chart of its catalog, its consent first (alta-onboarding-0.3, "A chart's install").
 */
export const chartGuide = (chart: string, space?: string): unknown => ({
  schema: "alta.onboarding/0.3", beats: [{ id: chart, kind: "quest", quest: planUid(chart, space) }],
});
/** What the game is asked to serve for one chart's install: the chart, or `<space>/<chart>` for an instance of a space. */
export const installKey = (chart: string, space?: string): string => (space && space !== "default" && space !== "machine" ? `${space}/${chart}` : chart);
type ServedQuest = { uid?: string; from?: { chart?: string }; steps?: { id?: string; selector?: string }[] };
/**
 * The guide of one step of a chart (a todo of System: do it again): one beat over the quest the server serves it in
 * (the chart's own install quest, or a quest whose `from` renders the chart, such as core.hear for local-transcription),
 * playing that step only. Undefined when no served quest has it.
 */
export function stepGuide(game: unknown, chart: string, step: string, space?: string): unknown {
  const quests = ((game as { game?: { branches?: { quests?: ServedQuest[] }[] } })?.game?.branches ?? []).flatMap(b => b.quests ?? []);
  // An instance of a space other than `default` has its own install quest (`core.<space>.<chart>.install`): its step is
  // played there, never in a quest of the machine that renders the same chart.
  const uid = planUid(chart, space), own = uid !== planUid(chart);
  const q = quests.find(x => (x.uid === uid || (!own && x.from?.chart === chart)) && (x.steps ?? []).some(s => s.id === step));
  // A need (`need-<id>`) goes with what follows from its answer: the sign-in, the pairing.
  const need = /^need-(.+)$/.exec(step);
  const only = need ? `need:${need[1]}` : step;
  // A provider's sign-in (`signin-need-<provider>`) goes with the one that follows it: the phone paired with the bot.
  const after = /^signin-need-[a-z0-9]+$/.test(step) ? `${step}-` : undefined;
  const shown = new Set((q?.steps ?? []).filter(s => s.id === step || s.selector === only || (after && s.id?.startsWith(after))).map(s => s.id));
  // The setup's own words for the steps it plays here.
  const words = (file.beats as { quest?: string; steps?: Record<string, unknown> }[]).find(b => b.quest === q?.uid)?.steps ?? {};
  const steps = Object.fromEntries(Object.entries(words).filter(([id]) => shown.has(id)));
  // A selector is read against a quest a guide renders from a chart (`from`, RFC 0003); a chart's own install quest is
  // named by its step ids, with the sign-in each provider of the need's step brings once it is picked (served then).
  const picks = need ? ((q?.steps ?? []).find(s => s.id === step) as { choices?: { id: string }[] } | undefined)?.choices?.map(c => c.id) ?? [] : [];
  const named = after ? [...shown] : q?.from ? [only] : [...new Set([...(q?.steps ?? []).map(s => s.id).filter(id => shown.has(id)), ...providerSigninSteps(picks)])];
  return q ? { schema: "alta.onboarding/0.3", beats: [{ id: chart, kind: "quest", quest: q.uid, only: named, ...(Object.keys(steps).length ? { steps } : {}) }] } : undefined;
}
/**
 * The charts agreed to whose install did not end, as the machine's document says it (alta.system/1 §6: a todo on a part
 * that is not there). The agreement writes the release, so a page closed right after it leaves a chart with a release and
 * nothing of it on the machine.
 */
export const leftToInstall = (doc: Pick<SystemDocument, "todo"> | null, space = "default"): ReadonlySet<string> =>
  new Set((doc?.todo ?? []).filter(t => /^part-/.test(t.step) && t.why === "ObjectMissing" && ["machine", "default", space].includes(t.space)).map(t => t.chart));
/**
 * The charts a chart's install asks for first and that are not installed (its `requires-<id>` steps, alta-chart §15): no
 * release in the served game (`charts`), or one of `left` (leftToInstall). In the order they must be installed.
 */
export function missingRequires(game: unknown, chart: string, space?: string, left: ReadonlySet<string> = new Set()): string[] {
  const g = game as { charts?: Record<string, string>; game?: { branches?: { quests?: (ServedQuest & { steps?: { id?: string; check?: { type?: string; id?: string } }[] })[] }[] } };
  const quests = (g?.game?.branches ?? []).flatMap(b => b.quests ?? []);
  const out: string[] = [];
  const visit = (id: string, depth: number, uid = planUid(id)) => {
    const q = quests.find(x => x.uid === uid);
    for (const st of q?.steps ?? []) {
      const req = st.check?.type === "chart" && /^requires-/.test(String(st.id)) ? st.check.id : undefined;
      if (!req || (g.charts?.[req] && !left.has(req)) || out.includes(req) || depth > 4) continue;
      visit(req, depth + 1);
      out.push(req);
    }
  };
  visit(chart, 0, planUid(chart, space));
  return out;
}

/**
 * The same, read on the machine now: the quests of what is missing are served once asked for. The space is always said
 * (undefined: the machine's, or the space `default`): the quest read without it is another instance's.
 */
export async function requiresFirst(client: Pick<AltaClient, "game">, source: Pick<SystemSource, "system">, chart: string, space: string | undefined): Promise<string[]> {
  const left = leftToInstall(await source.system().catch(() => null), space);
  let first: string[] = [];
  for (let i = 0; i < 4; i++) {
    const next = missingRequires(await client.game(false, [...first, installKey(chart, space)]), chart, space, left);
    if (next.join() === first.join()) break;
    first = next;
  }
  return first;
}

const installBeat = (id: string, space?: string) => ({ id, kind: "quest", quest: planUid(id, space) });
/** A chart's install with the charts it requires first: one beat per chart, the required ones before it. */
export const installGuide = (chart: string, first: readonly string[] = [], space?: string): unknown => ({
  schema: "alta.onboarding/0.3", beats: [...first.map(id => installBeat(id)), installBeat(chart, space)],
});

/**
 * A part of a chart done again (its todo's Resume), after the charts the chart asks for that are not installed: an add
 * left on the way has the chart, not yet the connector its part needs (Briefs without the reMarkable's tools).
 */
export const resumeGuide = (step: unknown, first: readonly string[] = []): unknown => {
  const g = step as { schema: string; beats: unknown[] };
  return { ...g, beats: [...first.map(id => installBeat(id)), ...g.beats] };
};

const KEY = "alta-os.token";

/** The server's token: taken from the address (`?t=…`, then removed, the `#…` kept) or this tab's. */
export function takeToken(): string {
  const q = new URLSearchParams(location.search);
  const t = q.get("t");
  if (t) {
    sessionStorage.setItem(KEY, t);
    q.delete("t");
    // The module asked (`#system`) stays in the address.
    history.replaceState(null, "", location.pathname + (q.size ? `?${q}` : "") + location.hash);
  }
  return sessionStorage.getItem(KEY) ?? "";
}

export interface Session { demo: boolean; client: AltaClient; /** The server's token (none in the demo). */ token?: string }

export async function openSession(): Promise<Session> {
  const token = takeToken();
  if (token && !new URLSearchParams(location.search).has("demo")) return { demo: false, client: createAltaClient({ token }), token };
  const { demoClient } = await import("../demo/demo");
  const q = new URLSearchParams(location.search);
  return { demo: true, client: demoClient({ slow: q.has("slow"), memory: Number(q.get("memory")) || undefined }) };
}
