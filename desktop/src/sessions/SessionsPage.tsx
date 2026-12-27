// The pages of sessions: the sessions of the workspace shown (`#sessions`), a new one (`#sessions/new`), one session
// (`#sessions/id/<id>`), up to four side by side (`#sessions/side`). What they show is the server's (GET /api/sessions…): a session's state, its items, its plan
// and what it asks are read, never computed here. The agents and the projects offered are the machine's document's.
// Words: strings.ts.
import { useMemo } from "react";
import { spaceAgents, spacesView, type SessionsSource, type SystemSpace } from "@altasystem/ui-core";
import type { SessionsRoute } from "../chrome/pages";
import type { Lang } from "../i18n/strings";
import type { SystemDoc } from "../system/source";
import { NewSession } from "./NewSession";
import { SessionsList } from "./SessionsList";
import { SessionView } from "./SessionView";
import { SideBySide } from "./SideBySide";
import "./sessions.css";

export function SessionsPage({ lang, source, route, system, space }: {
  lang: Lang; source: SessionsSource; route: SessionsRoute;
  /** The machine's document, as the window read it. */
  system: SystemDoc;
  /** The workspace shown; undefined while the document is not read. */
  space?: SystemSpace;
}) {
  const doc = system.state === "ready" ? system.doc : undefined;
  const row = useMemo(() => (doc && space ? spacesView(doc).spaces.find(s => s.id === space.id) : undefined), [doc, space]);
  const agents = useMemo(() => spaceAgents(row), [row]);
  const projects = useMemo(() => (row?.projects ?? []).map(p => ({ id: p.id, title: p.title })), [row]);
  if (route.view === "session") return <SessionView key={route.id} lang={lang} source={source} id={route.id} />;
  if (system.state === "loading" || !space) return <main className="main" id="sessions" aria-busy="true" />;
  if (route.view === "side") return <SideBySide key={space.id} lang={lang} source={source} space={space} ids={route.ids} />;
  if (route.view === "new") return <NewSession key={space.id} lang={lang} source={source} space={space} agents={agents} projects={projects} project={route.project} agent={route.agent} />;
  return <SessionsList key={space.id} lang={lang} source={source} space={space} agents={agents} projects={projects} />;
}
