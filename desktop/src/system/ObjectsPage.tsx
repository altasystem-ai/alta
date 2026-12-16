// System › every object (#system/objects, from the overview's "See everything, object by object"): what runs on this
// Mac, by chart and by object (agents, skills, automations, connections, proofs),
// each with its two states (in sync? does it work?), and what runs outside any chart. The UI library's
// <alta-system-list> draws it; here, only Alta Company's words around it and what an action does: it opens Setup over
// that chart's install, or the Charts page's drawer for a chart not added yet.
//
// It reads the system state document (alta.system/1) and the catalog from Alta OS's server (GET /api/system and
// GET /api/charts). While the server has no GET /api/system yet (it answers 404), and in the demo, the page shows the
// standard's example and says so; it reads the server as soon as the route answers.
import { resumeHash } from "./resume";
import { useEffect, useRef, useState } from "react";
import { liveOrDemo, systemSource } from "@altasystem/ui-core";
import { systemDemo } from "@altasystem/ui-core/testing";
import type { Session } from "../journey/session";
import { tr, type Lang } from "../i18n/strings";

type ListEl = HTMLElement & { source?: unknown };

export function ObjectsPage({ session, lang, go }: { session: Session; lang: Lang; go(page: "setup", chart?: string, step?: string): void }) {
  const box = useRef<HTMLDivElement>(null);
  const [example, setExample] = useState(session.demo);

  useEffect(() => {
    const el = document.createElement("alta-system-list") as ListEl;
    // A company's console shows what runs outside any chart (a game leaves it out).
    el.setAttribute("outside", "");
    el.source = session.demo ? systemDemo()
      : liveOrDemo(systemSource({ token: session.token }), systemDemo(), mode => setExample(mode === "demo"));
    // An action is the page's: a step of a chart's install opens Setup; the plan and a repair stay there too.
    // The row's action names its chart ({ chart, do, step? }): a todo (`do: "step"`) opens Setup over that one step;
    // an available chart (`do: "install"`), the Charts page's drawer that adds it.
    const onAction = (e: Event) => {
      const d = (e as CustomEvent<{ chart?: string; do?: string; step?: string; space?: string; connection?: string }>).detail;
      // An available chart is added from the Charts page's drawer: its questions, one agreement, its install.
      if (d?.do === "install" && d.chart) { location.hash = `#charts/${d.chart}/add`; return; }
      // A step of an instance of a space is played in that instance's own install (`?space=`).
      // A todo opens what is left to do (resume.ts): its connection's page, or Setup over that one step.
      if (d?.do === "step" && d.chart && d.step) { location.hash = resumeHash({ chart: d.chart, step: d.step, space: d.space, connection: d.connection }); return; }
      go("setup", d?.chart);
    };
    el.addEventListener("alta-system-action", onAction);
    box.current!.append(el);
    return () => { el.removeEventListener("alta-system-action", onAction); el.remove(); };
  }, [session, go]);

  useEffect(() => { box.current?.querySelector("alta-system-list")?.setAttribute("heading", tr(lang, "system.tabs")); }, [lang]);

  return (
    <>
      <p className="eyebrow">{tr(lang, "system.crumb", { page: tr(lang, "system.objects") })}</p>
      <h1>{tr(lang, "system.title")}</h1>
      <p className="lead">{tr(lang, "system.lead")}</p>
      {example && <p className="notice" role="note">{tr(lang, "system.demo")}</p>}
      <div className="system-list" ref={box} />
    </>
  );
}
