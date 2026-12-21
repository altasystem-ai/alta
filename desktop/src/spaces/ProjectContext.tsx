// The context of one project (`#spaces/<space>/projects/<project>/context`, RFC 0042): what every session started in
// the project is given with its first turn. The owner writes the instructions, marks files of the project's folder
// (the server lists the folder, read only: GET …/files) and names the agents of the workspace that work on it.
// Every change is one POST …/context; what the page shows afterwards is the server's answer.
import { useEffect, useState } from "react";
import {
  CONTEXT_FILES_MAX, CONTEXT_INSTRUCTIONS_MAX, agentKey, fileSize,
  type ProjectContext, type ProjectContextPatch, type ProjectFolder, type ProjectRow, type SessionAgent, type SpaceRow, type SpacesSource,
} from "@altasystem/ui-core";
import { textIn, type Lang } from "../i18n/strings";
import { Avatar, Icon, Pick } from "../sessions/parts";
import { refusalOf, useSend } from "./SpacesPage";
import { useProjectContext } from "./ProjectOverview";
import { t } from "./strings-projects";

export function ProjectContextTab({ lang, source, space, project, agents }: {
  lang: Lang; source: SpacesSource; space: SpaceRow; project: ProjectRow; agents: readonly SessionAgent[];
}) {
  const read = useProjectContext(source, space.id, project.id);
  const [changed, setChanged] = useState<ProjectContext>();
  const [saved, setSaved] = useState(false);
  const [editing, setEditing] = useState(false);
  const [picking, setPicking] = useState(false);
  const [draft, setDraft] = useState("");
  const { busy, refused, send } = useSend();
  const context = changed ?? read.context;
  if (context === undefined) return <p className="lead" aria-busy="true">{t(lang, "ctx.reading")}</p>;
  if (context === null) return <p className="notice" role="alert" data-part="context-unread">{t(lang, "ctx.unread", { error: read.error === undefined ? "" : refusalOf(read.error, lang) })}</p>;
  const change = async (patch: ProjectContextPatch) => {
    setSaved(false);
    const next = await send(() => source.setProjectContext(space.id, project.id, patch));
    if (next) { setChanged(next); setSaved(true); }
    return next;
  };
  const marked = context.files.map(f => f.path);
  const others = agents.filter(a => !context.agents.includes(agentKey(a)));
  const full = marked.length >= CONTEXT_FILES_MAX;
  return (
    <div className="project-context" data-part="context">
      {saved && <p className="notice spaces-done project-context-note" role="status" data-part="saved">{t(lang, "ctx.saved")}</p>}
      {refused !== undefined && <p className="spaces-refused project-context-note" role="alert" data-part="refused">{refusalOf(refused, lang)}</p>}
      <div className="project-context-col">
        <section className="instance-section" data-part="instructions" aria-labelledby="ctx-instructions">
          <div className="project-section-head">
            <h2 className="threads-section" id="ctx-instructions">{t(lang, "ctx.instructions")}</h2>
            {!editing && <button type="button" className="spaces-link" data-part="edit" onClick={() => { setDraft(context.instructions); setEditing(true); }}>{t(lang, context.instructions ? "act.edit" : "act.write")}</button>}
          </div>
          <p className="instance-small">{t(lang, "ctx.instructionsLead")}</p>
          {editing ? (
            <form className="project-instructions-form" onSubmit={async e => { e.preventDefault(); if (await change({ instructions: draft })) setEditing(false); }}>
              <textarea className="project-instructions-field" name="instructions" rows={8} autoFocus value={draft} maxLength={CONTEXT_INSTRUCTIONS_MAX} aria-label={t(lang, "ctx.instructionsField")} onChange={e => setDraft(e.target.value)} />
              <div className="spaces-form-acts">
                <button type="submit" className="spaces-button spaces-primary" disabled={busy}>{busy ? t(lang, "act.sending") : t(lang, "act.save")}</button>
                <button type="button" className="spaces-button" onClick={() => setEditing(false)}>{t(lang, "act.cancel")}</button>
                <span className="instance-small project-left">{t(lang, "ctx.left", { n: CONTEXT_INSTRUCTIONS_MAX - draft.length })}</span>
              </div>
            </form>
          ) : context.instructions ? <p className="project-instructions" data-part="instructions-text">{context.instructions}</p>
            : <p className="spaces-muted" data-part="instructions-none">{t(lang, "ctx.instructionsNone")}</p>}
        </section>
        <section className="instance-section" data-part="files" aria-labelledby="ctx-files">
          <div className="project-section-head">
            <h2 className="threads-section" id="ctx-files">{t(lang, "ctx.files")}</h2>
            {!picking && <button type="button" className="spaces-link" data-part="add-file" disabled={full} onClick={() => setPicking(true)}>{t(lang, "act.add")}</button>}
          </div>
          <p className="instance-small">{t(lang, "ctx.filesLead")}{full ? ` ${t(lang, "ctx.filesFull", { max: CONTEXT_FILES_MAX })}` : ""}</p>
          {context.files.length === 0 ? <p className="spaces-muted" data-part="files-none">{t(lang, "ctx.filesNone")}</p> : (
            <ul className="instance-rows project-files">
              {context.files.map(f => (
                <li key={f.path} data-file={f.path} data-missing={f.missing || undefined}>
                  <span className="project-file"><Icon name="file" /><code>{f.path}</code></span>
                  <span className="instance-side">
                    <span className="spaces-muted">{f.missing ? t(lang, "ctx.missing") : f.size !== undefined ? fileSize(f.size, lang) : ""}</span>
                    <button type="button" className="spaces-link" disabled={busy} aria-label={t(lang, "ctx.takeOutFile", { name: f.path })} onClick={() => void change({ files: marked.filter(x => x !== f.path) })}>{t(lang, "act.takeOut")}</button>
                  </span>
                </li>
              ))}
            </ul>
          )}
          {picking && <FilePicker lang={lang} source={source} space={space.id} project={project.id} marked={marked} busy={busy} full={full}
            onMark={path => void change({ files: [...marked, path] })} onClose={() => setPicking(false)} />}
        </section>
      </div>
      <div className="project-context-col">
        <section className="instance-section" data-part="agents" aria-labelledby="ctx-agents">
          <div className="project-section-head">
            <h2 className="threads-section" id="ctx-agents">{t(lang, "ctx.agents")}</h2>
            {others.length > 0 && (
              <Pick className="spaces-link" part="add-agent" label={t(lang, "ctx.agentAdd")} onPick={k => void change({ agents: [...context.agents, k] })}
                options={others.map(a => ({ id: agentKey(a), label: <><Avatar name={textIn(a.title, lang)} size={20} /><span>{textIn(a.title, lang)}</span></> }))}>
                {t(lang, "act.add")}
              </Pick>
            )}
          </div>
          <p className="instance-small">{t(lang, "ctx.agentsLead")}</p>
          {context.agents.length === 0 ? <p className="spaces-muted" data-part="agents-none">{t(lang, "ctx.agentsNone")}</p> : (
            <ul className="instance-rows project-agents">
              {context.agents.map(k => {
                const a = agents.find(x => agentKey(x) === k);
                const name = a ? textIn(a.title, lang) : k;
                return (
                  <li key={k} data-agent={k}>
                    <span className="project-file"><Avatar name={name} /><span>{name}</span>{!a && <span className="spaces-muted">· {t(lang, "ctx.agentGone")}</span>}</span>
                    <span className="instance-side">
                      <code className="spaces-muted">{k.split("/")[0]}</code>
                      <button type="button" className="spaces-link" disabled={busy} aria-label={t(lang, "ctx.takeOutAgent", { name })} onClick={() => void change({ agents: context.agents.filter(x => x !== k) })}>{t(lang, "act.takeOut")}</button>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

/** One folder of the project at a time (GET …/files?dir=): a folder opens, a file is marked. */
function FilePicker({ lang, source, space, project, marked, busy, full, onMark, onClose }: {
  lang: Lang; source: SpacesSource; space: string; project: string; marked: readonly string[]; busy: boolean; full: boolean; onMark(path: string): void; onClose(): void;
}) {
  const [dir, setDir] = useState("");
  const [folder, setFolder] = useState<ProjectFolder>();
  const [error, setError] = useState<unknown>();
  useEffect(() => {
    let gone = false;
    setFolder(undefined); setError(undefined);
    source.projectFolder(space, project, dir).then(f => { if (!gone) setFolder(f); }, e => { if (!gone) setError(e); });
    return () => { gone = true; };
  }, [source, space, project, dir]);
  // A path is said from the folder the listing is of: between a click on a folder and its listing, nothing is shown.
  const shown = folder?.dir === dir ? folder : undefined;
  const at = (name: string) => (dir ? `${dir}/${name}` : name);
  return (
    <div className="project-picker" data-part="file-picker" role="group" aria-label={t(lang, "ctx.pick")}>
      <div className="project-section-head">
        <span className="project-picker-dir"><Icon name="folder" /><code>{dir ? `/${dir}` : "/"}</code></span>
        <button type="button" className="spaces-link" data-part="picker-close" onClick={onClose}>{t(lang, "ctx.pickClose")}</button>
      </div>
      {error !== undefined && <p className="spaces-refused" role="alert">{refusalOf(error, lang)}</p>}
      {!shown && error === undefined && <p className="spaces-muted" aria-busy="true">…</p>}
      {shown && (
        <ul className="project-picker-rows">
          {dir && <li><button type="button" className="project-picker-entry" data-entry=".." onClick={() => setDir(dir.includes("/") ? dir.slice(0, dir.lastIndexOf("/")) : "")}><Icon name="back" /><span>{t(lang, "ctx.pickUp")}</span></button></li>}
          {shown.entries.length === 0 && <li className="spaces-muted">{t(lang, "ctx.pickEmpty")}</li>}
          {shown.entries.map(e => (
            <li key={e.name}>
              {e.kind === "dir"
                ? <button type="button" className="project-picker-entry" data-entry={at(e.name)} onClick={() => setDir(at(e.name))}><Icon name="folder" /><span>{e.name}</span><Icon name="right" size={12} /></button>
                : (
                  <span className="project-picker-entry" data-entry={at(e.name)}>
                    <Icon name="file" /><span>{e.name}</span>
                    <span className="spaces-muted">{e.size !== undefined ? fileSize(e.size, lang) : ""}</span>
                    {marked.includes(at(e.name)) ? <span className="spaces-muted" data-part="marked">{t(lang, "ctx.pickMarked")}</span>
                      : <button type="button" className="spaces-link" data-part="mark" disabled={busy || full} onClick={() => onMark(at(e.name))}>{t(lang, "act.add")}</button>}
                  </span>
                )}
            </li>
          ))}
          {shown.more && <li className="spaces-muted">{t(lang, "ctx.pickMore")}</li>}
        </ul>
      )}
    </div>
  );
}
