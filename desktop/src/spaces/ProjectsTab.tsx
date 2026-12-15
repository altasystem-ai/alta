// The tab Projects of a space (`#spaces/<space>/projects`, RFC 0029): the folders the space works on, each with the
// state of its project instances, from the machine's document (`spaces[].projects`, `releases[].project`: never a
// path); and "Add a project" (POST /api/spaces/<space>/projects { id, title, path }: the id proposed from the title with
// the grammar of a space id, the server's refusals ProjectPathTaken and ProjectPathRefused said in words). The page of
// one project is ProjectPage.tsx. Words: strings-projects.ts.
import { useEffect, useState, type FormEvent } from "react";
import { AltaError, PROJECT_REFUSALS, projectIdFrom, statusWord, type Project, type ProjectRefusal, type ProjectRow, type SpacesSource } from "@altasystem/ui-core";
import { spacesHash } from "../chrome/pages";
import type { Lang } from "../i18n/strings";
import { t as shell } from "./strings";
import { t } from "./strings-projects";
import { Panel, refusalOf, useSend } from "./SpacesPage";
import type { SpaceProps } from "./props";
import "./projects.css";

/** The server's refusal of a project: in words for ProjectPathTaken and ProjectPathRefused, as written otherwise. */
export function projectRefusal(e: unknown, lang: Lang): string {
  const err = e instanceof AltaError ? e : undefined;
  const word = [err?.reason, err?.code].find((w): w is ProjectRefusal => (PROJECT_REFUSALS as readonly unknown[]).includes(w));
  return word ? t(lang, `refused.${word}`) : refusalOf(e, lang);
}
export function ProjectRefused({ lang, e }: { lang: Lang; e: unknown }) {
  if (e === undefined) return null;
  const reason = e instanceof AltaError ? e.reason ?? e.code : undefined;
  return <p className="spaces-refused" role="alert" data-part="refused" data-reason={reason}>{projectRefusal(e, lang)}</p>;
}

/** The projects of a space with their folder (GET /api/spaces/<space>/projects): for the owner's page only. Undefined
 *  while reading; `null` when the server does not give them (a demo server, an older server). */
export function useProjectFolders(source: SpacesSource, space: string, again = 0): Project[] | null | undefined {
  const [list, setList] = useState<Project[] | null>();
  useEffect(() => {
    let gone = false;
    source.projects(space).then(l => { if (!gone) setList(l); }, () => { if (!gone) setList(null); });
    return () => { gone = true; };
  }, [source, space, again]);
  return list;
}

export function ProjectsTab({ lang, source, space, example, refresh }: SpaceProps) {
  const [adding, setAdding] = useState(false);
  const [done, setDone] = useState<{ title: string; id: string }>();
  return (
    <section className="space-projects" aria-label={shell(lang, "tab.projects")}>
      <div className="space-projects-head">
        <p className="lead">{t(lang, "tab.lead", { title: space.title })}</p>
        <button type="button" className="spaces-button spaces-primary" data-part="add-project" onClick={() => { setDone(undefined); setAdding(true); }} disabled={example}>{t(lang, "tab.add")}</button>
      </div>
      {example && <p className="notice" role="note">{t(lang, "tab.example")}</p>}
      {done && (
        <p className="notice spaces-done" role="status">
          {t(lang, "add.done", { title: done.title })} <a className="link link-strong" href={spacesHash({ view: "project", space: space.id, project: done.id })}>{t(lang, "row.open")}</a>
        </p>
      )}
      {adding && (
        <AddProject lang={lang} source={source} space={space.id} taken={space.projects.map(p => p.id)} onCancel={() => setAdding(false)}
          onDone={p => { setAdding(false); setDone({ title: p.title, id: p.id }); refresh(); }} />
      )}
      {space.projects.length === 0 && !adding && <p className="space-projects-empty" data-part="empty">{t(lang, "tab.empty")}</p>}
      <ul className="space-projects-list">
        {space.projects.map(p => <li key={p.id} data-project={p.id}><ProjectCard lang={lang} space={space.id} project={p} /></li>)}
      </ul>
    </section>
  );
}

function ProjectCard({ lang, space, project: p }: { lang: Lang; space: string; project: ProjectRow }) {
  const href = spacesHash({ view: "project", space, project: p.id });
  return (
    <article className="spaces-card" aria-labelledby={`project-${p.id}`}>
      <header className="spaces-card-head">
        <h2 id={`project-${p.id}`} className="spaces-card-title"><a href={href}>{p.title}</a></h2>
        <span className="spaces-card-id">{t(lang, "row.id", { id: p.id })}</span>
      </header>
      <dl className="spaces-rows">
        <div><dt>{t(lang, "row.installed")}</dt><dd data-part="instances">
          {p.instances.length ? p.instances.map(i => (
            <span key={i.chart} className="spaces-member" data-chart={i.chart}>
              <span className="spaces-dot" data-health={i.health} aria-hidden="true" />{i.chart} <span className="spaces-muted">· {statusWord("health", i.health, lang)}</span>
            </span>
          )) : <span className="spaces-muted">{t(lang, "row.nothing")}</span>}
        </dd></div>
        <div><dt>{t(lang, "row.tools")}</dt><dd data-part="tools"><span className="spaces-muted">{t(lang, "row.notRead")}</span></dd></div>
        <div><dt>{t(lang, "row.state")}</dt><dd data-part="state"><span className="spaces-dot" data-health={p.health} aria-hidden="true" />{statusWord("health", p.health, lang)}</dd></div>
      </dl>
      <footer className="spaces-card-acts">
        <a className="link link-strong" href={href}>{t(lang, "row.open")}</a>
      </footer>
    </article>
  );
}

function AddProject({ lang, source, space, taken, onCancel, onDone }: { lang: Lang; source: SpacesSource; space: string; taken: string[]; onCancel(): void; onDone(p: Project): void }) {
  const [title, setTitle] = useState("");
  const [id, setId] = useState("");
  const [idTouched, setIdTouched] = useState(false);
  const [path, setPath] = useState("");
  const shownId = idTouched ? id : projectIdFrom(title, taken);
  const { busy, refused, send } = useSend();
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const made = await send(() => source.addProject(space, { id: shownId, title: title.trim(), path: path.trim() }));
    if (made) onDone(made);
  };
  return (
    <Panel title={t(lang, "add.title")} label={t(lang, "add.title")} lead={<p className="spaces-panel-lead">{t(lang, "add.lead")}</p>}>
      <form className="spaces-form" onSubmit={submit} data-part="add-project-form">
        <label className="spaces-field">
          <span className="spaces-label">{t(lang, "add.name")}</span>
          <input name="title" type="text" value={title} maxLength={120} autoComplete="off" onChange={e => setTitle(e.target.value)} required />
          <span className="spaces-hint">{t(lang, "add.nameHint")}</span>
        </label>
        <label className="spaces-field">
          <span className="spaces-label">{t(lang, "add.id")}</span>
          <input name="id" type="text" value={shownId} maxLength={64} autoComplete="off" spellCheck={false} onChange={e => { setIdTouched(true); setId(e.target.value); }} required />
          <span className="spaces-hint">{t(lang, "add.idHint")}</span>
        </label>
        <label className="spaces-field">
          <span className="spaces-label">{t(lang, "add.path")}</span>
          <input name="path" type="text" className="space-projects-path" value={path} maxLength={1024} autoComplete="off" spellCheck={false} onChange={e => setPath(e.target.value)} required />
          <span className="spaces-hint">{t(lang, "add.pathHint")}</span>
        </label>
        <ProjectRefused lang={lang} e={refused} />
        <div className="spaces-form-acts">
          <button type="submit" className="spaces-button spaces-primary" disabled={busy}>{busy ? t(lang, "act.sending") : t(lang, "add.submit")}</button>
          <button type="button" className="spaces-button" onClick={onCancel}>{t(lang, "act.cancel")}</button>
        </div>
      </form>
    </Panel>
  );
}
