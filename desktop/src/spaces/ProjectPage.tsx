// The page of one project of a space (`#spaces/<space>/projects/<project>`, RFC 0029): its title (renamed with POST
// …/projects/<project>/title), its folder (only from GET /api/spaces/<space>/projects, the owner's own page: the
// machine's document never carries a path), its project instances (the document's `releases[].project`, with their
// title from the catalog of the project), the charts made for projects that can be installed in it (the catalog's
// scope `project`, installed through the add-chart flow with `project` next to `space`), the team the kit installed in
// the folder (what `project.read` gives: until it is read, the page says so), and its removal (POST …/remove/plan, then
// POST …/remove with the plan's digest; the folder is never moved or deleted), and "Ask the team" (AskTeam.tsx: the
// executor project.run through the run engine, its plan card agreed by the owner).
// The page has four tabs (RFC 0042, and the automations of a project): Overview (`…/projects/<project>`: a new session in the project, its sessions that
// wait, run and ended last: ProjectOverview.tsx), Sessions (`…/sessions`: the project's sessions, the list of the
// Sessions page), Automations (`…/automations`: what runs on its own in the project, ../automations/ProjectAutomations.tsx) and Context (`…/context`: what its sessions share, ProjectContext.tsx, then its folder and what is
// installed in it).
// Props: props.ts ProjectProps. Words: strings-projects.ts.
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  addRows, fullDate, spaceCatalogSource, statusWord, textOf,
  type ProjectRemovePlan, type ProjectRow, type SpaceCatalogSource, type SpaceChart,
} from "@altasystem/ui-core";
import { spaceCatalogDemo } from "@altasystem/ui-core/testing";
import { spacesHash } from "../chrome/pages";
import type { Lang } from "../i18n/strings";
import { Frame } from "./frame";
import type { ProjectProps } from "./props";
import { Panel, useSend } from "./SpacesPage";
import { ProjectRefused, useProjectFolders } from "./ProjectsTab";
import { AskTeam } from "./AskTeam";
import { ProjectContextTab } from "./ProjectContext";
import { ProjectOverview, useProjectSessions } from "./ProjectOverview";
import { SessionsList } from "../sessions/SessionsList";
import { sessionsSourceOf } from "../sessions/source";
import { sessionsHash } from "../chrome/pages";
import { spaceAgents } from "@altasystem/ui-core";
import { ProjectAutomations, useProjectAutomations } from "../automations/ProjectAutomations";
import "../sessions/sessions.css";
import { t } from "./strings-projects";
import "./threads.css";
import "./projects.css";

const said = (x: unknown, lang: Lang) => textOf(x as never, lang);

/** The catalog of the project, read once: the titles of its instances, the charts that can go in it. */
function useCatalog(source: SpaceCatalogSource, space: string, project: string) {
  const [charts, setCharts] = useState<SpaceChart[]>();
  const [error, setError] = useState<unknown>();
  useEffect(() => {
    let gone = false;
    source.catalog(space, project).then(c => { if (!gone) setCharts(c); }, e => { if (!gone) setError(e); });
    return () => { gone = true; };
  }, [source, space, project]);
  return { charts, error };
}

type Open = "rename" | "remove" | undefined;

export function ProjectPage(p: ProjectProps) {
  const { lang, space, project, projectId, example } = p;
  const back = <p className="eyebrow"><a className="spaces-back" href={spacesHash({ view: "space", space: space.id, tab: "projects" })}>{t(lang, "page.back", { title: space.title })}</a></p>;
  if (!project) {
    return (
      <Frame id="space-project">
        {back}
        <p className="notice" role="alert" data-part="missing">{t(lang, "page.missing", { id: projectId, title: space.title })}</p>
      </Frame>
    );
  }
  return <ProjectView {...p} project={project} back={back} example={example} />;
}

function ProjectView(p: ProjectProps & { project: ProjectRow; back: ReactNode }) {
  const { lang, source, space, project, session, example, back, refresh, go, tab } = p;
  const sessions = useMemo(() => sessionsSourceOf(session), [session]);
  const agents = useMemo(() => spaceAgents(space), [space]);
  const rows = useProjectSessions(sessions, space.id, project.id);
  const automations = useProjectAutomations(session, space.id, project.id);
  const tabs = [
    { id: undefined, label: t(lang, "tabs.overview") },
    { id: "sessions" as const, label: t(lang, "tabs.sessions"), count: rows?.sessions.length ? `${rows.sessions.length}${rows.next ? "+" : ""}` : undefined },
    { id: "automations" as const, label: t(lang, "tabs.automations"), count: automations.page?.automations.length ? String(automations.page.automations.length) : undefined },
    { id: "context" as const, label: t(lang, "tabs.context") },
  ];
  const [open, setOpen] = useState<Open>();
  const [done, setDone] = useState<string>();
  const [again, setAgain] = useState(0);
  const folders = useProjectFolders(source, space.id, again);
  const folder = folders?.find(f => f.id === project.id);
  const catalogSource = useMemo<SpaceCatalogSource>(() => (example || session.demo ? spaceCatalogDemo() : spaceCatalogSource({ token: session.token })), [example, session]);
  const { charts, error } = useCatalog(catalogSource, space.id, project.id);
  const made = useMemo(() => (charts ? addRows(charts, space.id, project.id) : undefined), [charts, space.id, project.id]);
  const offer = useMemo(() => made?.filter(r => !project.instances.some(i => i.chart === r.id)), [made, project]);
  /** A chart's title as the catalog gives it; undefined when the catalog does not have it (its id is shown). */
  const titleOf = (chart: string) => { const c = charts?.find(x => x.id === chart); return c?.title ? said(c.title, lang) : undefined; };
  return (
    <Frame id="space-project">
      {back}
      <header className="instance-head" data-project={project.id}>
        <div>
          <h1>{project.title}</h1>
          <p className="instance-line">
            {/* A project with nothing installed in it has no state to tell: the document says "unknown", and the page says nothing. */}
            {project.health !== "unknown" && <span data-part="health"><span className="spaces-dot" data-health={project.health} aria-hidden="true" />{statusWord("health", project.health, lang)}</span>}
            <span className="spaces-muted">{t(lang, "row.id", { id: project.id })}</span>
          </p>
        </div>
        <span className="spaces-acts-right project-acts">
          <a className="spaces-button spaces-primary" data-part="new-session" href={sessionsHash({ view: "new", space: space.id, project: project.id })}>{t(lang, "act.newSession")}</a>
          <button type="button" className="spaces-link" data-part="rename" onClick={() => { setDone(undefined); setOpen("rename"); }} disabled={example}>{t(lang, "act.rename")}</button>
          <button type="button" className="spaces-link" data-part="remove" onClick={() => { setDone(undefined); setOpen("remove"); }} disabled={example}>{t(lang, "act.remove")}</button>
        </span>
      </header>
      {done && <p className="notice spaces-done" role="status">{done}</p>}
      {open === "rename" && <RenameProject {...p} onCancel={() => setOpen(undefined)} onDone={() => { setOpen(undefined); setDone(t(lang, "rename.done")); setAgain(n => n + 1); refresh(); }} />}
      {open === "remove" && <RemoveProject {...p} onCancel={() => setOpen(undefined)} onDone={() => { refresh(); go(spacesHash({ view: "space", space: space.id, tab: "projects" })); }} />}
      <nav className="project-tabs" aria-label={t(lang, "tabs.label", { title: project.title })}>
        {tabs.map(x => (
          <a key={x.id ?? "overview"} href={spacesHash({ view: "project", space: space.id, project: project.id, ...(x.id ? { tab: x.id } : {}) })} data-tab={x.id ?? "overview"} aria-current={tab === x.id ? "page" : undefined}>
            {x.label}{x.count && <span className="project-tab-count">{x.count}</span>}
          </a>
        ))}
      </nav>
      {tab === undefined && <ProjectOverview lang={lang} source={source} sessions={sessions} space={space} project={project} agents={agents} rows={rows} />}
      {tab === "sessions" && <SessionsList lang={lang} source={sessions} space={space} agents={agents} projects={[]} inProject={project.id} />}
      {tab === "automations" && <ProjectAutomations lang={lang} project={project} state={automations} />}
      {tab === "context" && <ProjectContextTab lang={lang} source={source} space={space} project={project} agents={agents} />}
      {tab === "context" && <div className="instance-grid">
        <div className="instance-col">
          <section className="instance-section" data-part="charts" aria-label={t(lang, "charts.title")}>
            <h2 className="threads-section">{t(lang, "charts.title")}</h2>
            {project.instances.length === 0 ? <p>{t(lang, "charts.none")}</p> : (
              <ul className="instance-rows">
                {project.instances.map(i => (
                  <li key={i.chart} data-chart={i.chart}>
                    <span className="instance-main">
                      <strong>{titleOf(i.chart) ?? i.chart}</strong>
                      <span className="instance-small">{titleOf(i.chart) ? `${i.chart} · ` : ""}{t(lang, "charts.version", { version: i.version })}</span>
                    </span>
                    <span className="instance-side"><span className="spaces-dot" data-health={i.health} aria-hidden="true" />{statusWord("health", i.health, lang)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="instance-section" data-part="offer" aria-label={t(lang, "charts.offer")}>
            <h2 className="threads-section">{t(lang, "charts.offer")}</h2>
            {error !== undefined ? <p className="spaces-refused" role="alert">{t(lang, "charts.failed", { error: String((error as Error)?.message ?? error) })}</p>
              : !offer ? <p aria-busy="true">{t(lang, "charts.reading")}</p>
              : offer.length === 0 ? <p>{t(lang, made?.length ? "charts.offerAll" : "charts.offerNone")}</p>
              : (
                <ul className="instance-rows">
                  {offer.map(r => (
                    <li key={r.id} data-chart={r.id}>
                      <span className="instance-main">
                        <strong>{said(r.title, lang)}</strong>
                        {r.summary && <span className="instance-small">{said(r.summary, lang)}</span>}
                      </span>
                      {!r.not && !example
                        ? <a className="spaces-button spaces-primary space-project-install" data-part="install" href={spacesHash({ view: "add", space: space.id, project: project.id, chart: r.id })}>{t(lang, "charts.install")}</a>
                        : <a className="spaces-link" href={spacesHash({ view: "add", space: space.id, project: project.id, chart: r.id })}>{t(lang, "charts.see")}</a>}
                    </li>
                  ))}
                </ul>
              )}
          </section>
          <TeamSection lang={lang} project={project} space={space.id} session={session} example={example} />
        </div>
        <div className="instance-col">
          <section className="instance-section" data-part="folder" aria-label={t(lang, "page.folder")}>
            <h2 className="threads-section">{t(lang, "page.folder")}</h2>
            <dl className="spaces-rows">
              <div><dt>{t(lang, "page.path")}</dt><dd data-part="path">{folder ? <code className="space-project-path">{folder.path}</code> : folders === undefined ? "…" : <span className="spaces-muted">{t(lang, "page.folderHidden")}</span>}</dd></div>
              {folder && <div><dt>{t(lang, "page.created")}</dt><dd>{fullDate(folder.createdAt, lang)}</dd></div>}
            </dl>
            <p className="instance-small space-project-note">{t(lang, "page.folderNote")}</p>
          </section>
        </div>
      </div>}
    </Frame>
  );
}

/** The team the kit installed in the folder, as `project.read` gives it; until the folder is read, the page says so. */
function TeamSection({ lang, project, space, session, example }: { lang: Lang; project: ProjectRow; space: string; session: ProjectProps["session"]; example?: boolean }) {
  const installed = project.instances.length > 0;
  const [asking, setAsking] = useState(false);
  return (
    <section className="instance-section" data-part="team" aria-label={t(lang, "team.title")}>
      <h2 className="threads-section">{t(lang, "team.title")}</h2>
      <p>{t(lang, "team.lead")}</p>
      {!installed ? <p className="spaces-missing" data-part="team-none">{t(lang, "team.none")}</p> : (
        <>
          <dl className="spaces-rows space-project-team">
            <div><dt>{t(lang, "team.agents")}</dt><dd data-part="team-agents"><span className="spaces-muted">{t(lang, "row.notRead")}</span></dd></div>
            <div><dt>{t(lang, "team.reports")}</dt><dd data-part="team-reports"><span className="spaces-muted">{t(lang, "row.notRead")}</span></dd></div>
            <div><dt>{t(lang, "team.questions")}</dt><dd data-part="team-questions"><span className="spaces-muted">{t(lang, "row.notRead")}</span></dd></div>
          </dl>
          <div className="space-project-ask">
            <button type="button" className="spaces-button spaces-primary" data-part="ask-team" onClick={() => setAsking(true)} disabled={example || asking}>{t(lang, "run.open")}</button>
          </div>
          {asking && <AskTeam lang={lang} client={session.client} space={space} project={project.id} title={project.title} onClose={() => setAsking(false)} />}
          <div className="space-project-ask">
            <button type="button" className="spaces-button" data-part="ask-model" disabled aria-describedby="project-ask-note">{t(lang, "team.ask")}</button>
            <p className="instance-small" id="project-ask-note">{t(lang, "team.askNote")}</p>
          </div>
        </>
      )}
    </section>
  );
}

function RenameProject({ lang, source, space, project, onCancel, onDone }: ProjectProps & { project: ProjectRow; onCancel(): void; onDone(): void }) {
  const [title, setTitle] = useState(project.title);
  const { busy, refused, send } = useSend();
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (await send(() => source.renameProject(space.id, project.id, title.trim()))) onDone();
  };
  return (
    <Panel title={t(lang, "rename.title", { title: project.title })} label={t(lang, "rename.title", { title: project.title })} lead={<p className="spaces-panel-lead">{t(lang, "rename.note", { id: project.id })}</p>}>
      <form className="spaces-form" onSubmit={submit}>
        <label className="spaces-field">
          <span className="spaces-label">{t(lang, "rename.name")}</span>
          <input name="title" type="text" value={title} maxLength={120} autoComplete="off" onChange={e => setTitle(e.target.value)} required />
        </label>
        <ProjectRefused lang={lang} e={refused} />
        <div className="spaces-form-acts">
          <button type="submit" className="spaces-button spaces-primary" disabled={busy}>{busy ? t(lang, "act.sending") : t(lang, "rename.submit")}</button>
          <button type="button" className="spaces-button" onClick={onCancel}>{t(lang, "act.cancel")}</button>
        </div>
      </form>
    </Panel>
  );
}

function RemoveProject({ lang, source, space, project, onCancel, onDone }: ProjectProps & { project: ProjectRow; onCancel(): void; onDone(): void }) {
  const [plan, setPlan] = useState<ProjectRemovePlan>();
  const [planRefused, setPlanRefused] = useState<unknown>();
  const { busy, refused, send } = useSend();
  useEffect(() => { source.removeProjectPlan(space.id, project.id).then(setPlan, setPlanRefused); }, [source, space.id, project.id]);
  const remove = async () => {
    if (plan && await send(() => source.removeProject(space.id, project.id, plan.digest))) onDone();
  };
  return (
    <Panel title={t(lang, "remove.title", { title: project.title })} label={t(lang, "remove.title", { title: project.title })}
      lead={<p className="spaces-panel-lead" data-part="folder-stays"><strong>{t(lang, "remove.folder")}</strong></p>}>
      {planRefused !== undefined ? (
        <>
          <ProjectRefused lang={lang} e={planRefused} />
          <div className="spaces-form-acts"><button type="button" className="spaces-button" onClick={onCancel}>{t(lang, "act.close")}</button></div>
        </>
      ) : !plan ? <p aria-busy="true">{t(lang, "remove.reading")}</p> : (
        <div className="spaces-plan" data-part="plan">
          {plan.instances.length > 0 && (
            <>
              <p className="spaces-label">{t(lang, "remove.first")}</p>
              <ul className="spaces-plan-first">{plan.instances.map(i => <li key={i.chart}>{i.chart}</li>)}</ul>
              <p className="spaces-hint">{t(lang, "remove.keepFiles")}</p>
            </>
          )}
          <p>{t(lang, "remove.leave")}</p>
          <ProjectRefused lang={lang} e={refused} />
          <div className="spaces-form-acts">
            <button type="button" className="spaces-button spaces-danger" onClick={remove} disabled={busy}>{busy ? t(lang, "act.sending") : t(lang, "remove.submit", { title: project.title })}</button>
            <button type="button" className="spaces-button" onClick={onCancel}>{t(lang, "remove.keep")}</button>
          </div>
        </div>
      )}
    </Panel>
  );
}
