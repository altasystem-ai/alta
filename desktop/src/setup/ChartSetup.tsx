// One chart's install (System's "See the plan"), or one of its steps: the UI library's <alta-journey>, which reads the
// guide through the page's client, lists every step with its state and plays the current one (plan card, agreement,
// run with its progress, sign-in, choice, proof). Nothing is decided here. The setup of the machine is FirstSetup.
import { useEffect, useRef, useState } from "react";
import { spaceClient, type AltaClient, type JourneyView } from "@altasystem/ui-core";
import { SHIPPED, chartGuide, installGuide, installKey, requiresFirst, resumeGuide, stepGuide, type Session } from "../journey/session";
import { systemSourceOf } from "../system/source";
import { tr, textIn, type Lang } from "../i18n/strings";

type JourneyEl = HTMLElement & {
  onboarding?: unknown;
  shipped?: readonly string[];
  view?: JourneyView;
  journey?: { get(): { game?: { caps?: Record<string, boolean> } } };
  client?: AltaClient;
};
type Beat = { id: string; quest?: string; say?: { en?: string; fr?: string } };

export function ChartSetup({ session, lang, chart, step, space, go }: { session: Session; lang: Lang; chart: string; step?: string; space?: string; go?(page: "setup"): void }) {
  // One step of a chart (a todo of System), or one chart's install. The
  // step's guide needs the served game (which quest serves the step; the chart's install quest asked, which a chart
  // the setup played is served only on ask); until it is read, nothing is drawn.
  // A chart's install plays first the charts it requires that are not installed yet (alta-os before briefing): each
  // has its own install quest, asked with the game until no new one shows. The guide reads the quests, not the proofs:
  // the game the server keeps is enough (no check run again); the journey proves the steps.
  const [guide, setGuide] = useState<unknown>();
  // One step asked and not found: never the whole install in its place (a todo's Resume opens that step or nothing).
  // `missing`: no served quest has the step; `unread`: the game could not be read.
  const [lost, setLost] = useState<"missing" | "unread">();
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let gone = false;
    setLost(undefined);
    const source = systemSourceOf(session);
    if (step) {
      // The install quest of an instance of a space is served only when asked for as `<space>/<chart>`.
      // A part of the chart cannot be done before the charts it asks for: those not installed yet are played first.
      const first = /^part-/.test(step) ? requiresFirst(session.client, source, chart, space) : Promise.resolve([]);
      Promise.all([session.client.game(false, [installKey(chart, space)]), first]).then(
        ([g, f]) => { if (gone) return; const s = stepGuide(g, chart, step, space); if (s) setGuide(resumeGuide(s, f)); else setLost("missing"); },
        () => { if (!gone) setLost("unread"); });
      return () => { gone = true; };
    }
    requiresFirst(session.client, source, chart).then(first => installGuide(chart, first)).then(g => { if (!gone) setGuide(g); }, () => { if (!gone) setGuide(chartGuide(chart)); });
    return () => { gone = true; };
  }, [session, chart, step, space, tries]);
  const box = useRef<HTMLDivElement>(null);
  const el = useRef<JourneyEl | null>(null);
  const [missing, setMissing] = useState<Beat[]>([]);
  const [writesOff, setWritesOff] = useState(false);

  // Made once: the element keeps its runs while the page re-renders around it.
  useEffect(() => {
    if (!guide) return;
    const j = document.createElement("alta-journey") as JourneyEl;
    j.setAttribute("play", "");
    j.setAttribute("hide-skipped", "");
    // One step of a chart asked to change (a need's or a value's Change on its page): reopened once it is done, played
    // under the list (the panel's brief view holds only the step to do now).
    if (step && /^(need|value)-/.test(step)) j.setAttribute("change", step);
    else j.setAttribute("panel", "");
    const onChange = () => {
      // A chart the server serves no install for (one the setup itself installs, or not in its catalog): the setup.
      if (j.view?.missing?.includes(chart)) { go?.("setup"); return; }
      const beats = (guide as { beats: Beat[] }).beats;
      setMissing((j.view?.missing ?? []).map(id => beats.find(b => b.id === id)).filter((b): b is Beat => !!b));
      setWritesOff(!session.demo && j.journey?.get().game?.caps?.setup === false);
    };
    j.addEventListener("alta-journey-change", onChange);
    // Every request about an instance of a space names its space (an answer, a change, the drive).
    if (space) j.client = spaceClient(session.client, space, { token: () => session.token ?? "" });
    // A chart Alta OS ships was agreed to with the setup.
    if (SHIPPED.includes(chart)) j.shipped = SHIPPED;
    j.onboarding = guide;
    box.current!.append(j);
    el.current = j;
    // The step panel is fixed on the right edge, over the page: the page leaves it its width while it shows.
    const main = box.current!.closest<HTMLElement>(".main");
    const fit = () => {
      const r = j.querySelector<HTMLElement>("alta-quest-rail");
      const b = r?.getBoundingClientRect();
      const shown = !!r && !r.hidden && r.getAttribute("aria-hidden") !== "true" && !!b && b.width > 0 && b.right >= window.innerWidth - 1;
      main?.style.setProperty("--alta-panel", shown ? `${Math.ceil(b!.width)}px` : "0px");
    };
    const sizes = new ResizeObserver(fit);
    const seen = new MutationObserver(() => { const r = j.querySelector("alta-quest-rail"); if (r) sizes.observe(r); fit(); });
    seen.observe(j, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "aria-hidden", "style", "data-state", "data-size"] });
    window.addEventListener("resize", fit);
    fit();
    return () => {
      sizes.disconnect(); seen.disconnect(); window.removeEventListener("resize", fit);
      j.removeEventListener("alta-journey-change", onChange); j.remove(); el.current = null;
    };
  }, [session, chart, guide, space]);

  useEffect(() => { el.current?.setAttribute("heading", tr(lang, "setup.steps")); }, [lang]);

  return (
    <main className="main" id="setup">
      <div className="page">
        <p className="eyebrow">{tr(lang, "nav.setup")}{session.demo ? ` · ${tr(lang, "demo.note")}` : ""}</p>
        <h1>{tr(lang, "setup.title")}</h1>
        <p className="lead">{tr(lang, step ? "setup.step" : "setup.chart", { chart })} <a className="link" href="#setup">{tr(lang, "setup.all")}</a></p>
        {writesOff && <p className="notice" role="note">{tr(lang, "setup.writesOff")}</p>}
        {missing.map(b => (
          <p key={b.id} className="notice" role="note">{tr(lang, "setup.missing", { what: textIn(b.say, lang), quest: b.quest ?? "" })}</p>
        ))}
        {lost && (
          <div className="notice" role="alert" data-part="step-lost">
            <p>{lost === "missing" ? tr(lang, "setup.lost", { step: step ?? "", chart }) : tr(lang, "setup.lostRead")}</p>
            <p>
              <a className="link link-strong" href="#system">{tr(lang, "setup.lostSystem")}</a>
              {lost === "unread" && <> · <button type="button" className="link" onClick={() => setTries(n => n + 1)}>{tr(lang, "setup.again")}</button></>}
            </p>
          </div>
        )}
        {!guide && !lost && <p role="status">{tr(lang, "setup.reading")}</p>}
        <div className="journey" ref={box} />
      </div>
    </main>
  );
}
