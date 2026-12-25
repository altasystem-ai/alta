// The pages of spaces (`#spaces…`, chrome/pages.ts SpacesRoute). This file is the shell: it reads the machine's
// document and the queue of decisions (never the spaces file, never a count of its own: what waits is the queue's
// `waiting`), and opens the list, one space (SpacePage.tsx: its header and its tabs), the page of one instance
// (InstancePage.tsx), the page of one project (ProjectPage.tsx) or adding a chart to the space or to one of its projects
// (AddChart.tsx), each with the props of props.ts.
//
// The list (`#spaces`): each space with its title, its lead and its members (their agents), what waits, its state;
// "Add a space" (POST /api/spaces: the id proposed from the name, the server's refusal shown as written); per space,
// where to talk (POST /api/spaces/<space>/talk: a bot cannot create a group, so the page says what the owner does by
// hand and what the plan card asks), rename (POST …/title) and remove (POST …/remove/plan: what goes first, then POST
// …/remove with the plan's digest). Every change goes through those routes and their capability (install).
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  AltaError, TURNED_OFF, channelProviders, spaceIdFrom, spacesView, statusWord, TALK_FOR,
  type Decisions, type SpaceRemovePlan, type SpaceRow, type SpacesSource, type SystemDocument, type Talk, type TalkFor,
} from "@altasystem/ui-core";
import { spacesHash, type SpacesRoute } from "../chrome/pages";
import { textIn, type Lang } from "../i18n/strings";
import type { Session } from "../journey/session";
import { titled } from "../system/source";
import { t } from "./strings";
import { SpacePage } from "./SpacePage";
import { InstancePage } from "./InstancePage";
import { CreateAgent } from "../agents/CreateAgent";
import { AddChart } from "./AddChart";
import { ProjectPage } from "./ProjectPage";
import { ProjectsTab } from "./ProjectsTab";
import type { SpaceProps } from "./props";
import { Back, Frame } from "./frame";

const go = (hash: string) => { location.hash = hash; };

/** What the server said when it refused, as written (its `error`, then its problems), and why when it is the capability. */
export function refusalOf(e: unknown, lang: Lang): string {
  const err = e instanceof AltaError ? e : undefined;
  const said = err ? [err.code, ...(err.problems ?? [])].join(" · ") : String(e);
  return err?.code === TURNED_OFF ? `${t(lang, "refused", { error: said })} ${t(lang, "refused.off")}` : t(lang, "refused", { error: said });
}

/** The reasons of GET /api/system for a machine whose document is not written yet (alta-system-1). */
const NOT_READ = ["NoDocument", "NoTarget"];
/** After a gesture the server writes the document again; it is read now and once more a moment later. */
const AGAIN_MS = 1500;
/** While the machine is not read yet, how often the document is asked for again. */
const NOT_READ_POLL_MS = 5000;

/** The machine's document and the queue, read once and again on demand; `changed`: the window reads its own again too. */
function useMachine(source: SpacesSource, lang: Lang, changed: () => void) {
  const [system, setSystem] = useState<SystemDocument>();
  const [queue, setQueue] = useState<Decisions | null>();
  const [error, setError] = useState<string>();
  const [notRead, setNotRead] = useState(false);
  const [n, setN] = useState(0);
  useEffect(() => {
    let gone = false;
    source.system().then(d => { if (!gone) { setSystem(d); setError(undefined); setNotRead(false); } }, e => {
      if (gone) return;
      if (e instanceof AltaError && e.status === 404 && NOT_READ.includes(e.reason ?? "")) setNotRead(true);
      else setError(e instanceof AltaError ? e.code : String(e));
    });
    source.decisions().then(q => { if (!gone) setQueue(q); }, () => { if (!gone) setQueue(null); });
    return () => { gone = true; };
  }, [source, n]);
  useEffect(() => {
    if (!notRead) return;
    const t = setInterval(() => setN(x => x + 1), NOT_READ_POLL_MS);
    return () => clearInterval(t);
  }, [notRead]);
  // A chart whose state is not read yet (a setting just changed): asked again for a minute.
  const tries = useRef(0);
  useEffect(() => {
    if (!system?.releases.some(r => r.sync === "unknown")) { tries.current = 0; return; }
    if (tries.current >= 12) return;
    const t = setTimeout(() => { tries.current++; setN(x => x + 1); }, NOT_READ_POLL_MS);
    return () => clearTimeout(t);
  }, [system]);
  const refresh = useCallback(() => { const read = () => { setN(x => x + 1); changed(); }; read(); setTimeout(read, AGAIN_MS); }, [changed]);
  const said = useMemo(() => system && titled(system, lang), [system, lang]);
  return { system: said, queue, error, notRead, refresh };
}

export function SpacesPage({ session, lang, route, source, changed }: { session: Session; lang: Lang; route: SpacesRoute; source: SpacesSource; changed(): void }) {
  const { system, queue, error, notRead, refresh } = useMachine(source, lang, changed);
  const view = useMemo(() => (system ? spacesView(system, queue) : undefined), [system, queue]);
  const example = source.mode() === "demo";
  if (error) return <Frame id="spaces"><p className="notice" role="alert">{t(lang, "list.failed", { error })}</p></Frame>;
  // Not read yet: a space can still be added (its document is written right after).
  if (notRead && !system) {
    return route.view === "list"
      ? <SpaceList lang={lang} source={source} spaces={[]} example={example} refresh={refresh} notRead />
      : <Frame id="spaces"><Back lang={lang} /><p className="notice" role="status">{t(lang, "list.notRead")}</p></Frame>;
  }
  if (!system || !view) return <Frame id="spaces"><p className="lead" aria-busy="true">{t(lang, "list.loading")}</p></Frame>;
  if (route.view === "list") return <SpaceList lang={lang} source={source} spaces={view.spaces} example={example} refresh={refresh} />;
  const space = view.spaces.find(s => s.id === route.space);
  if (!space) {
    return (
      <Frame id="spaces">
        <Back lang={lang} />
        <p className="notice" role="alert">{t(lang, "space.missing", { id: route.space })}</p>
      </Frame>
    );
  }
  const p: SpaceProps = { lang, source, space, system, example, go, refresh, client: session.client };
  if (route.view === "instance") return <InstancePage key={`${space.id}/${route.chart}`} {...p} chart={route.chart} tab={route.tab} instance={space.instances.find(i => i.chart === route.chart)} />;
  if (route.view === "project") return <ProjectPage key={`${space.id}/${route.project}`} {...p} session={session} projectId={route.project} tab={route.tab} project={space.projects.find(x => x.id === route.project)} />;
  if (route.view === "add") {
    const project = route.project !== undefined ? space.projects.find(x => x.id === route.project) : undefined;
    if (route.project !== undefined && !project) return <ProjectPage key={`${space.id}/${route.project}`} {...p} session={session} projectId={route.project} />;
    return <AddChart key={`${space.id}/${route.project ?? ""}/${route.chart ?? ""}`} {...p} session={session} chart={route.chart} {...(project ? { project } : {})} />;
  }
  if (route.view === "create") return <CreateAgent key={`${space.id}/${route.draft ?? ""}`} {...p} session={session} draft={route.draft} />;
  if (route.tab === "projects") return <ProjectsTab key={space.id} {...p} session={session} />;
  return <SpacePage key={space.id} {...p} route={route} />;
}


// ---------------------------------------------------------------- the list

type Open = { kind: "add" } | { kind: "rename" | "talk" | "remove"; space: SpaceRow } | undefined;

function SpaceList({ lang, source, spaces, example, refresh, notRead }: { lang: Lang; source: SpacesSource; spaces: SpaceRow[]; example: boolean; refresh(): void; notRead?: boolean }) {
  const [open, setOpen] = useState<Open>();
  const [done, setDone] = useState<{ text: string; next?: string }>();
  const close = () => setOpen(undefined);
  const finished = (text: string, next?: string) => { setOpen(undefined); setDone({ text, ...(next ? { next } : {}) }); refresh(); };
  return (
    <Frame id="spaces">
      <div className="spaces-head">
        <div>
          <p className="eyebrow">{t(lang, "list.title")}</p>
          <h1>{t(lang, "list.title")}</h1>
          <p className="lead">{t(lang, "list.lead")}</p>
        </div>
        <button type="button" className="spaces-button spaces-primary" onClick={() => { setDone(undefined); setOpen({ kind: "add" }); }} disabled={example}>{t(lang, "list.add")}</button>
      </div>
      {example && <p className="notice" role="note">{t(lang, "list.example")}</p>}
      {notRead && <p className="notice" role="status">{t(lang, "list.notRead")}</p>}
      {done && (
        <p className="notice spaces-done" role="status">
          {done.text}{done.next && <> <a className="link link-strong" href={done.next}>{t(lang, "add.next")}</a></>}
        </p>
      )}
      {open?.kind === "add" && <AddSpace lang={lang} source={source} taken={spaces.map(s => s.id)} onCancel={close} onDone={(title, id) => finished(t(lang, "add.done", { title }), spacesHash({ view: "add", space: id }))} />}
      <ul className="spaces-list">
        {spaces.map(s => (
          <li key={s.id} data-space={s.id}>
            <SpaceCard lang={lang} space={s} example={example} act={kind => { setDone(undefined); setOpen({ kind, space: s }); }} />
            {open && open.kind !== "add" && open.space.id === s.id && (
              open.kind === "rename" ? <RenameSpace lang={lang} source={source} space={s} onCancel={close} onDone={() => finished(t(lang, "rename.done"))} />
                : open.kind === "talk" ? <TalkGroup lang={lang} source={source} space={s} onCancel={close} />
                : <RemoveSpace lang={lang} source={source} space={s} onCancel={close} onDone={title => finished(t(lang, "remove.done", { title }))} />
            )}
          </li>
        ))}
      </ul>
    </Frame>
  );
}

const agentsOf = (lang: Lang, i: SpaceRow["instances"][number]) => i.agents.map(a => textIn(a.title, lang)).join(", ") || i.chart;

function SpaceCard({ lang, space: s, example, act }: { lang: Lang; space: SpaceRow; example: boolean; act(kind: "rename" | "talk" | "remove"): void }) {
  const lead = s.instances.find(i => i.lead);
  // An instance that gives the main agent its work (the document's `through`) is the main agent's directing, not a member.
  const members = s.instances.filter(i => !i.lead && !i.through.length);
  const waits = s.waiting === undefined ? t(lang, "row.unread") : s.waiting === 0 ? t(lang, "row.nothing") : s.waiting === 1 ? t(lang, "row.one") : t(lang, "row.many", { n: s.waiting });
  return (
    <article className="spaces-card" aria-labelledby={`space-${s.id}`}>
      <header className="spaces-card-head">
        <h2 id={`space-${s.id}`} className="spaces-card-title"><a href={spacesHash({ view: "space", space: s.id, tab: "team" })}>{s.title}</a></h2>
        <span className="spaces-card-id">{t(lang, "row.id", { id: s.id })}</span>
      </header>
      <dl className="spaces-rows">
        <div><dt>{t(lang, "row.lead")}</dt><dd data-part="lead">{s.mainLead
          ? <span data-main={s.mainLead.through ? "on" : "off"}>{textIn(s.mainLead.title, lang)} <span className="spaces-muted">· {t(lang, "row.mainLead")} · {t(lang, s.mainLead.through ? "row.directingOn" : "row.directingOff")}</span></span>
          : lead ? <>{agentsOf(lang, lead)} <span className="spaces-muted">· {lead.chart}</span></> : t(lang, "row.none")}</dd></div>
        <div><dt>{t(lang, "row.members")}</dt><dd data-part="members">{members.length ? members.map(m => <span key={m.chart} className="spaces-member">{agentsOf(lang, m)} <span className="spaces-muted">· {m.chart}{m.roles.length ? ` · ${m.roles.join(", ")}` : ""}</span></span>) : t(lang, "row.none")}</dd></div>
        <div><dt>{t(lang, "row.waits")}</dt><dd data-part="waiting">{s.waiting ? <a className="link" href={spacesHash({ view: "space", space: s.id, tab: "decisions" })}>{waits}</a> : waits}</dd></div>
        <div><dt>{t(lang, "row.state")}</dt><dd data-part="state"><span className="spaces-dot" data-health={s.health} aria-hidden="true" />{statusWord("health", s.health, lang)}</dd></div>
      </dl>
      {s.idle.length > 0 && <p className="spaces-missing" data-part="idle">{t(lang, "row.idle")}</p>}
      {s.missing.map(m => <p key={`${m.chart}/${m.role}`} className="spaces-missing">{m.role === "lead" ? t(lang, "row.missingLead") : t(lang, "row.missingRole", { role: m.role })}</p>)}
      <footer className="spaces-card-acts">
        <a className="link link-strong" href={spacesHash({ view: "space", space: s.id, tab: "team" })}>{t(lang, "list.open")}</a>
        <span className="spaces-acts-right">
          <button type="button" className="spaces-link" onClick={() => act("rename")} disabled={example}>{t(lang, "act.rename")}</button>
          <button type="button" className="spaces-link" onClick={() => act("talk")} disabled={example}>{t(lang, "act.talk")}</button>
          {s.removable && <button type="button" className="spaces-link" onClick={() => act("remove")} disabled={example}>{t(lang, "act.remove")}</button>}
        </span>
      </footer>
    </article>
  );
}

/** A form's state while it sends: the server's refusal, as written, stays until the next try. */
export function useSend() {
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState<unknown>();
  const send = async <T,>(f: () => Promise<T>): Promise<T | undefined> => {
    setBusy(true); setRefused(undefined);
    try { return await f(); } catch (e) { setRefused(e); return undefined; } finally { setBusy(false); }
  };
  return { busy, refused, send };
}
export function Refused({ lang, e }: { lang: Lang; e: unknown }) {
  return e === undefined ? null : <p className="spaces-refused" role="alert" data-part="refused">{refusalOf(e, lang)}</p>;
}

export function Panel({ title, lead, children, label }: { title: string; lead?: ReactNode; children: ReactNode; label: string }) {
  return (
    <section className="spaces-panel" aria-label={label}>
      <h2 className="spaces-panel-title">{title}</h2>
      {lead}
      {children}
    </section>
  );
}

function AddSpace({ lang, source, taken, onCancel, onDone }: { lang: Lang; source: SpacesSource; taken: string[]; onCancel(): void; onDone(title: string, id: string): void }) {
  const [title, setTitle] = useState("");
  const [id, setId] = useState("");
  const [idTouched, setIdTouched] = useState(false);
  const shownId = idTouched ? id : spaceIdFrom(title, taken);
  const { busy, refused, send } = useSend();
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const made = await send(() => source.add(shownId, title));
    if (made) onDone(made.title, made.id);
  };
  return (
    <Panel title={t(lang, "add.title")} label={t(lang, "add.title")} lead={<p className="spaces-panel-lead">{t(lang, "add.lead")}</p>}>
      <form className="spaces-form" onSubmit={submit}>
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
        <Refused lang={lang} e={refused} />
        <div className="spaces-form-acts">
          <button type="submit" className="spaces-button spaces-primary" disabled={busy}>{busy ? t(lang, "act.sending") : t(lang, "add.submit")}</button>
          <button type="button" className="spaces-button" onClick={onCancel}>{t(lang, "act.cancel")}</button>
        </div>
      </form>
    </Panel>
  );
}

function RenameSpace({ lang, source, space, onCancel, onDone }: { lang: Lang; source: SpacesSource; space: SpaceRow; onCancel(): void; onDone(): void }) {
  const [title, setTitle] = useState(space.title);
  const { busy, refused, send } = useSend();
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (await send(() => source.rename(space.id, title))) onDone();
  };
  return (
    <Panel title={t(lang, "rename.title", { title: space.title })} label={t(lang, "rename.title", { title: space.title })} lead={<p className="spaces-panel-lead">{t(lang, "rename.note", { id: space.id })}</p>}>
      <form className="spaces-form" onSubmit={submit}>
        <label className="spaces-field">
          <span className="spaces-label">{t(lang, "rename.name")}</span>
          <input name="title" type="text" value={title} maxLength={120} autoComplete="off" onChange={e => setTitle(e.target.value)} required />
        </label>
        <Refused lang={lang} e={refused} />
        <div className="spaces-form-acts">
          <button type="submit" className="spaces-button spaces-primary" disabled={busy}>{busy ? t(lang, "act.sending") : t(lang, "rename.submit")}</button>
          <button type="button" className="spaces-button" onClick={onCancel}>{t(lang, "act.cancel")}</button>
        </div>
      </form>
    </Panel>
  );
}

/** The channels whose groups the runtime routes to a workspace's agents (core/charts/plan.ts placeGroup). */
const GROUP_PROVIDERS = ["telegram"];

function TalkGroup({ lang, source, space, onCancel }: { lang: Lang; source: SpacesSource; space: SpaceRow; onCancel(): void }) {
  // A workspace's group is routed by the runtime on Telegram only (channel.group): the other channels are offered once
  // their groups are routed too. Elsewhere, every agent answers in the direct messages of each channel connected.
  const providers = channelProviders().filter(p => GROUP_PROVIDERS.includes(p.id));
  const [title, setTitle] = useState(space.title);
  const [id, setId] = useState("");
  const [idTouched, setIdTouched] = useState(false);
  const [provider, setProvider] = useState(providers[0]?.id ?? "");
  const [forWho, setFor] = useState<TalkFor>("all");
  const [groups, setGroups] = useState<Talk[]>();
  const shownId = idTouched ? id : spaceIdFrom(title) || "main";
  const { busy, refused, send } = useSend();
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const s = await send(() => source.talk(space.id, { id: shownId, title, provider, for: forWho }));
    if (s) setGroups(s.talk ?? []);
  };
  return (
    <Panel title={t(lang, "talk.title", { title: space.title })} label={t(lang, "talk.title", { title: space.title })}
      lead={<><p className="spaces-panel-lead">{t(lang, "talk.lead")}</p><ol className="spaces-steps">{provider === "telegram" && <li>{t(lang, "talk.byHand")}</li>}<li>{t(lang, "talk.card")}</li></ol></>}>
      {groups ? (
        <div role="status">
          <p className="spaces-done-line">{t(lang, "talk.done", { title })}</p>
          <p className="spaces-label">{t(lang, "talk.groups")}</p>
          <ul className="spaces-groups">{groups.map(g => <li key={g.id}><strong>{g.title}</strong> <span className="spaces-muted">· {g.id} · {g.provider} · {t(lang, `talk.for.${g.for}`)}</span></li>)}</ul>
          <div className="spaces-form-acts"><button type="button" className="spaces-button" onClick={onCancel}>{t(lang, "act.close")}</button></div>
        </div>
      ) : (
        <form className="spaces-form" onSubmit={submit}>
          <label className="spaces-field">
            <span className="spaces-label">{t(lang, "talk.name")}</span>
            <input name="title" type="text" value={title} maxLength={120} autoComplete="off" onChange={e => setTitle(e.target.value)} required />
          </label>
          <label className="spaces-field">
            <span className="spaces-label">{t(lang, "talk.id")}</span>
            <input name="id" type="text" value={shownId} maxLength={32} autoComplete="off" spellCheck={false} onChange={e => { setIdTouched(true); setId(e.target.value); }} required />
          </label>
          <label className="spaces-field">
            <span className="spaces-label">{t(lang, "talk.provider")}</span>
            <select name="provider" value={provider} onChange={e => setProvider(e.target.value)}>
              {providers.map(p => <option key={p.id} value={p.id}>{textIn(p.label, lang)}</option>)}
            </select>
          </label>
          <fieldset className="spaces-field spaces-choice">
            <legend className="spaces-label">{t(lang, "talk.for")}</legend>
            {TALK_FOR.map(f => (
              <label key={f}><input type="radio" name="for" value={f} checked={forWho === f} onChange={() => setFor(f)} /> {t(lang, `talk.for.${f}`)}</label>
            ))}
          </fieldset>
          <Refused lang={lang} e={refused} />
          <div className="spaces-form-acts">
            <button type="submit" className="spaces-button spaces-primary" disabled={busy}>{busy ? t(lang, "act.sending") : t(lang, "talk.submit")}</button>
            <button type="button" className="spaces-button" onClick={onCancel}>{t(lang, "act.cancel")}</button>
          </div>
        </form>
      )}
    </Panel>
  );
}

function RemoveSpace({ lang, source, space, onCancel, onDone }: { lang: Lang; source: SpacesSource; space: SpaceRow; onCancel(): void; onDone(title: string): void }) {
  const [plan, setPlan] = useState<SpaceRemovePlan>();
  const [planRefused, setPlanRefused] = useState<unknown>();
  const { busy, refused, send } = useSend();
  useEffect(() => { source.removePlan(space.id).then(setPlan, setPlanRefused); }, [source, space.id]);
  const remove = async () => {
    if (!plan) return;
    const r = await send(() => source.remove(space.id, plan.digest));
    if (r) onDone(space.title);
  };
  const archive = plan?.steps.find(s => s.id === "archive");
  const leave = plan?.steps.find(s => s.id === "leave");
  return (
    <Panel title={t(lang, "remove.title", { title: space.title })} label={t(lang, "remove.title", { title: space.title })}>
      {planRefused !== undefined ? <Refused lang={lang} e={planRefused} /> : !plan ? <p aria-busy="true">{t(lang, "remove.reading")}</p> : (
        <div className="spaces-plan" data-part="plan">
          {plan.instances.length > 0 && (
            <>
              <p className="spaces-label">{t(lang, "remove.first")}</p>
              <ul className="spaces-plan-first">
                {plan.instances.map(i => (
                  <li key={i.chart}><a className="link" href={spacesHash({ view: "instance", space: space.id, chart: i.chart })}>{i.chart}</a>{i.lead && <span className="spaces-muted"> · {t(lang, "remove.leadMark")}</span>}</li>
                ))}
              </ul>
              <p className="spaces-hint">{t(lang, "remove.firstNote")}</p>
            </>
          )}
          {archive && "folders" in archive && <p>{t(lang, "remove.archive", { folders: archive.folders.join(", "), to: archive.to })}</p>}
          {leave && "file" in leave && <p>{t(lang, "remove.leave", { file: leave.file })}</p>}
          <p>{t(lang, "remove.after")}</p>
          <Refused lang={lang} e={refused} />
          <div className="spaces-form-acts">
            <button type="button" className="spaces-button spaces-danger" onClick={remove} disabled={busy || plan.instances.length > 0}>{busy ? t(lang, "act.sending") : t(lang, "remove.submit", { title: space.title })}</button>
            <button type="button" className="spaces-button" onClick={onCancel}>{t(lang, "remove.keep")}</button>
          </div>
        </div>
      )}
      {(planRefused !== undefined) && <div className="spaces-form-acts"><button type="button" className="spaces-button" onClick={onCancel}>{t(lang, "act.close")}</button></div>}
    </Panel>
  );
}
