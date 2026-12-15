// System › Channels: where the agents talk with people and the messages they read (RFC 0031 §4), and connecting
// Telegram there: one group per workspace, a topic for each agent (no other layout is offered).
//
// Routes served: `#system/channels` (the list) and `#system/channels/telegram[?space=<space>]` (the Telegram flow).
// The list reads the machine's document (alta.system/1 `connections`, kind `channel`): nothing is computed here. The
// flow has three steps:
//   1. a workspace (`spaces` of the document) and its agents that talk on a channel: the instances of its catalog
//      (`GET /api/charts?space=`) whose `uses` has a need of kind `channel`;
//   2. how to make the bot with BotFather and the group, then one gesture: the workspace gets a Telegram group if it has
//      none (`POST /api/spaces/<space>/talk`), says it talks on Telegram (`POST /api/spaces/<space>/channels/telegram`),
//      and each agent's channel need moves to Telegram (`/api/charts/change/plan` then `/api/charts/change`, or
//      `/api/charts/answer` before its release is Ready);
//   3. the install of each agent moved, played in <alta-journey>: the bot's token card (channel.connect, typed in the
//      card, never here), then the agent's topic in the group (channel.group: the group found from a /start).
// The demo shows the list and the flow, and connects nothing.
import { useEffect, useMemo, useRef, useState } from "react";
import {
  liveOrDemo, spaceCatalogSource, textOf, spaceClient, spaceTalk, systemSource,
  type SpaceCatalogSource, type SpaceChart, type SystemDocument,
} from "@altasystem/ui-core";
import { spaceCatalogDemo, systemDemo } from "@altasystem/ui-core/testing";
import { planUid } from "@alta/core/charts/plan-uid";
import type { Session } from "../../journey/session";
import type { Lang } from "../../i18n/strings";
import { refusalOf } from "../../spaces/SpacesPage";
import { spacesSourceOf } from "../../spaces/source";
import { t, type Key } from "./strings";
import "./channels.css";

export type ChannelsRoute = { view: "list" } | { view: "telegram"; space?: string };
const ROUTE = /^#system\/channels(?:\/(telegram)(?:\?space=([a-z][a-z0-9-]{1,31}))?)?\/?$/;
/** What `#system/channels…` opens, or undefined for any other address. */
export function channelsRouteOf(hash: string): ChannelsRoute | undefined {
  const m = ROUTE.exec(hash);
  if (!m) return undefined;
  return m[1] ? { view: "telegram", ...(m[2] ? { space: m[2] } : {}) } : { view: "list" };
}
/** The address of a route (the inverse of channelsRouteOf). */
export const channelsHash = (r: ChannelsRoute): string =>
  r.view === "list" ? "#system/channels" : `#system/channels/telegram${r.space ? `?space=${r.space}` : ""}`;

type Conn = SystemDocument["connections"][number];
const TELEGRAM = "telegram";
const BOTFATHER = "https://t.me/BotFather";

/** The machine's document, read once (the demo's in the demo, or while the server has none). */
function useSystem(session: Session) {
  const [doc, setDoc] = useState<SystemDocument | null>();
  const [demo, setDemo] = useState(session.demo);
  const [error, setError] = useState<unknown>();
  const [round, setRound] = useState(0);
  useEffect(() => {
    let gone = false;
    const src = session.demo ? systemDemo() : liveOrDemo(systemSource({ token: session.token }), systemDemo(), m => { if (!gone) setDemo(m === "demo"); });
    src.system().then(d => { if (!gone) setDoc(d); }, e => { if (!gone) setError(e); });
    return () => { gone = true; };
  }, [session, round]);
  return { doc, demo, error, reload: () => setRound(r => r + 1) };
}

/** Whether the server may install (`caps.install` of GET /api/game). */
function useInstallOn(session: Session, demo: boolean): boolean | undefined {
  const [on, setOn] = useState<boolean>();
  useEffect(() => {
    if (demo) { setOn(false); return; }
    let gone = false;
    session.client.game().then(g => { if (!gone) setOn((g as { caps?: { install?: boolean } })?.caps?.install !== false); }, () => { if (!gone) setOn(false); });
    return () => { gone = true; };
  }, [session, demo]);
  return on;
}

export function ChannelsPage({ session, lang, route }: { session: Session; lang: Lang; route: ChannelsRoute }) {
  const sys = useSystem(session);
  return (
    <main className="main system channels" id="system">
      <div className="page page-wide">
        {route.view === "telegram"
          ? <TelegramConnect session={session} lang={lang} space={route.space} {...sys} />
          : <ChannelList lang={lang} {...sys} />}
      </div>
    </main>
  );
}

// ---------------------------------------------------------------- the list

const word = (lang: Lang, k: string): string => t(lang, k as Key);

function ChannelList({ lang, doc, demo, error }: { lang: Lang; doc: SystemDocument | null | undefined; demo: boolean; error: unknown }) {
  const rows = (doc?.connections ?? []).filter(c => c.kind === "channel");
  return (
    <>
      <p className="eyebrow">{t(lang, "eyebrow")}</p>
      <h1>{t(lang, "title")}</h1>
      <p className="lead">{t(lang, "lead")}</p>
      {demo && <p className="notice" role="note">{t(lang, "demo")}</p>}
      {error !== undefined ? <p className="notice" role="alert">{t(lang, "failed", { error: refusalOf(error, lang) })}</p>
        : doc === undefined ? <p className="spaces-hint" role="status">{t(lang, "loading")}</p>
        : rows.length === 0 ? <p className="spaces-hint">{t(lang, "none")}</p>
        : <ul className="channels-list">{rows.map(c => <ChannelRow key={c.id} lang={lang} c={c} />)}</ul>}
    </>
  );
}

function ChannelRow({ lang, c }: { lang: Lang; c: Conn }) {
  const shown = c.status === "connected" ? c.directions.uses : c.directions.can;
  const from = c.from === "owner" || c.from === "setup" ? t(lang, `from.${c.from}` as Key) : c.from ? t(lang, "from.chart", { chart: c.from }) : undefined;
  const telegram = c.provider === TELEGRAM && c.status !== "soon";
  return (
    <li className="channels-row" data-connection={c.id} data-status={c.status}>
      <div className="channels-row-main">
        <p className="channels-name">{c.title[lang]} <span className="channels-status" data-status={c.status}>{word(lang, `status.${c.status}`)}</span></p>
        <p className="channels-uses">{shown.map(d => <span key={d} className="channels-chip" data-on={c.directions.uses.includes(d) ? "" : undefined}>{word(lang, `use.${d}`)}</span>)}</p>
        {c.detail && <p className="spaces-hint">{c.detail[lang]}</p>}
        <p className="spaces-hint">
          {c.usedBy.length ? t(lang, "usedBy", { who: c.usedBy.join(", ") }) : t(lang, "usedByNone")}
          {from && <> · {from}</>}
        </p>
      </div>
      {telegram && (
        <a className="setup-button channels-act" href={channelsHash({ view: "telegram" })}>
          {c.status === "connected" ? t(lang, "manage") : t(lang, "connect")}
        </a>
      )}
    </li>
  );
}

// ---------------------------------------------------------------- connecting Telegram

/** An agent of a workspace that talks on a channel: its instance, its channel need, the provider it goes with now. */
interface Talker { chart: string; title: string; need: string; provider?: string }

/**
 * The instances of a space's catalog that talk on a channel (their `uses`, RFC 0031 §7), as the catalog says them. The
 * machine's own charts (scope `machine`) are the space `default`'s only.
 */
export function talkersOf(charts: readonly SpaceChart[], lang: Lang, space: string): Talker[] {
  return charts.flatMap(c => {
    if (!c.installed || (c.scope === "machine" && space !== "default")) return [];
    const u = (c.uses ?? []).find(x => "need" in x && x.kind === "channel") as { need: string; provider?: string } | undefined;
    if (!u) return [];
    const name = textOf((c.agents?.length === 1 ? c.agents[0].name : c.title) as never, lang) || c.id;
    return [{ chart: c.id, title: name, need: u.need, ...(u.provider ? { provider: u.provider } : {}) }];
  });
}

type JourneyEl = HTMLElement & { onboarding?: unknown; view?: { complete?: boolean } };

function TelegramConnect({ session, lang, space: asked, doc, demo, error, reload }: { session: Session; lang: Lang; space?: string; doc: SystemDocument | null | undefined; demo: boolean; error: unknown; reload(): void }) {
  const spaces = doc?.spaces ?? [];
  const [space, setSpace] = useState<string | undefined>(asked);
  useEffect(() => { if (!space && spaces.length) setSpace(spaces[0].id); }, [space, spaces]);
  const catalog = useMemo<SpaceCatalogSource>(() => (demo ? spaceCatalogDemo() : spaceCatalogSource({ token: session.token })), [demo, session]);
  const [talkers, setTalkers] = useState<Talker[]>();
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [going, setGoing] = useState(false);
  const [refused, setRefused] = useState<string[]>([]);
  const [moved, setMoved] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const installOn = useInstallOn(session, demo);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!space) return;
    let gone = false;
    setTalkers(undefined);
    catalog.catalog(space).then(cs => {
      if (gone) return;
      const ts = talkersOf(cs, lang, space);
      setTalkers(ts);
      setPicked(new Set(ts.map(x => x.chart)));
    }, () => { if (!gone) setTalkers([]); });
    return () => { gone = true; };
  }, [catalog, space, lang]);

  const bot = doc?.connections.find(c => c.provider === TELEGRAM)?.status === "connected";
  const chosen = (talkers ?? []).filter(x => picked.has(x.chart));

  const go = async () => {
    if (!space) return;
    setGoing(true); setRefused([]);
    const said: string[] = [];
    const ok: string[] = [];
    try {
      const spaces = spacesSourceOf(session);
      const group = spaceTalk(doc, space, TELEGRAM)[0] ?? await spaces.talk(space, { id: TELEGRAM, title: "Telegram", provider: TELEGRAM, for: "all" }).then(() => ({ id: TELEGRAM }));
      await spaces.channel(space, TELEGRAM, { uses: ["talk"] });
      const client = spaceClient(session.client, space, {
        token: () => session.token ?? "",
        talk: () => chosen.map(x => ({ chart: x.chart, need: x.need, talk: group.id, provider: TELEGRAM })),
      });
      for (const x of chosen) {
        try {
          const a = { id: x.chart, need: x.need, provider: TELEGRAM };
          const p = await client.chartChangePlan(a);
          if (p.inPlace) await client.chartAnswer(a);
          else if (!p.same) await client.chartChange({ ...a, revision: p.from.revision });
          ok.push(x.chart);
        } catch (e) { said.push(t(lang, "tg.bot.refused", { agent: x.title, error: refusalOf(e, lang) })); }
      }
    } catch (e) { said.push(refusalOf(e, lang)); }
    setRefused(said); setMoved(ok); setGoing(false);
    if (ok.length) { setStep(3); reload(); }
  };

  // Step 3: the install of each agent moved, step by step (the token's card, then its topic in the group).
  useEffect(() => {
    if (step !== 3 || !space || !moved.length) return;
    const j = document.createElement("alta-journey") as JourneyEl;
    j.setAttribute("play", ""); j.setAttribute("hide-skipped", "");
    j.addEventListener("alta-journey-change", () => { if (j.view?.complete) setDone(true); });
    j.onboarding = { schema: "alta.onboarding/0.3", beats: moved.map(chart => ({ id: chart, kind: "quest", quest: planUid(chart, space) })) };
    box.current?.append(j);
    return () => j.remove();
  }, [step, space, moved]);

  const off = demo || installOn === false;
  return (
    <>
      <p className="eyebrow"><a className="link" href={channelsHash({ view: "list" })}>{t(lang, "tg.eyebrow")}</a></p>
      <h1>{t(lang, "tg.title")}</h1>
      <p className="lead">{t(lang, "tg.lead")}</p>
      {demo ? <p className="notice" role="note">{t(lang, "demo")}</p> : installOn === false && <p className="notice" role="note">{t(lang, "tg.off")}</p>}
      {error !== undefined && <p className="notice" role="alert">{t(lang, "failed", { error: refusalOf(error, lang) })}</p>}
      <ol className="channels-steps" aria-label={t(lang, "tg.title")}>
        <li data-step="1" data-state={step === 1 ? "now" : "done"}>
          <section className="channels-panel">
            <p className="spaces-label">{t(lang, "tg.step", { n: 1 })} · {t(lang, "tg.where.title")}</p>
            {step === 1 ? (
              <>
                <p className="spaces-hint">{t(lang, "tg.where.lead")}</p>
                <label className="spaces-field">
                  <span className="spaces-label">{t(lang, "tg.where.space")}</span>
                  <select value={space ?? ""} onChange={e => setSpace(e.target.value)}>
                    {spaces.map(s => <option key={s.id} value={s.id}>{s.title ?? s.id}</option>)}
                  </select>
                </label>
                <fieldset className="spaces-field spaces-choice">
                  <legend className="spaces-label">{t(lang, "tg.where.agents")}</legend>
                  {talkers === undefined ? <p className="spaces-hint" role="status">{t(lang, "loading")}</p>
                    : talkers.length === 0 ? <p className="spaces-hint">{t(lang, "tg.where.none")}</p>
                    : talkers.map(x => (
                      <label key={x.chart} data-chart={x.chart}>
                        <input type="checkbox" checked={picked.has(x.chart)} onChange={e => setPicked(s => { const n = new Set(s); if (e.target.checked) n.add(x.chart); else n.delete(x.chart); return n; })} />
                        {" "}{x.title}{x.provider === TELEGRAM && <span className="spaces-muted"> · {t(lang, "tg.where.already")}</span>}
                      </label>
                    ))}
                </fieldset>
                <p><button type="button" className="setup-button" disabled={!chosen.length} onClick={() => setStep(2)}>{t(lang, "tg.where.go")}</button></p>
              </>
            ) : <p className="spaces-hint">{spaces.find(s => s.id === space)?.title ?? space} · {chosen.map(x => x.title).join(", ")}</p>}
          </section>
        </li>
        <li data-step="2" data-state={step === 2 ? "now" : step > 2 ? "done" : "later"}>
          <section className="channels-panel">
            <p className="spaces-label">{t(lang, "tg.step", { n: 2 })} · {t(lang, "tg.bot.title")}</p>
            {step === 2 && (
              <>
                <p className="spaces-hint">{t(lang, "tg.bot.lead")}</p>
                {bot && <p className="notice" role="note">{t(lang, "tg.bot.done")}</p>}
                <ol className="channels-howto">
                  {(["s1", "s2", "s3", "s4", "s5"] as const).filter(s => !bot || s === "s4" || s === "s5").map(s => (
                    <li key={s} data-howto={s}>
                      <p className="channels-howto-do">{t(lang, `tg.bot.${s}` as Key)}</p>
                      <p className="spaces-hint">{t(lang, `tg.bot.${s}.more` as Key)}</p>
                      {s === "s1" && <a className="link" href={BOTFATHER} target="_blank" rel="noreferrer">{t(lang, "tg.bot.s1.link")}</a>}
                    </li>
                  ))}
                </ol>
                {refused.map((r, i) => <p key={i} className="notice" role="alert">{r}</p>)}
                <p><button type="button" className="setup-button" disabled={off || going} onClick={() => void go()}>{going ? t(lang, "tg.bot.going") : t(lang, "tg.bot.go")}</button></p>
              </>
            )}
          </section>
        </li>
        <li data-step="3" data-state={step === 3 ? (done ? "done" : "now") : "later"}>
          <section className="channels-panel">
            <p className="spaces-label">{t(lang, "tg.step", { n: 3 })} · {t(lang, "tg.run.title")}</p>
            {step === 3 && (
              <>
                <p className="spaces-hint">{t(lang, "tg.run.lead")}</p>
                {refused.map((r, i) => <p key={i} className="notice" role="alert">{r}</p>)}
                <div className="journey" ref={box} />
                {done && <p className="notice" role="status">{t(lang, "tg.run.done")}</p>}
                <p><a className="link" href={channelsHash({ view: "list" })}>{t(lang, "tg.close")}</a></p>
              </>
            )}
          </section>
        </li>
      </ol>
    </>
  );
}
