// The tab Knowledge of a space: its profile (each block, its state, its text) and its documents.
//
// Routes served: `#spaces/<space>/knowledge` (chrome/pages.ts SpacesRoute { view: "space", tab: "knowledge" }).
// A document open (`…/knowledge/<document id>`) is KnowledgeDocument.tsx.
// Props (props.ts SpaceProps): lang, source (SpacesSource: profile(space), documents(space, q), document(space, id)),
//   space (SpaceRow: id, title, instances, waiting, knowledge), system (SystemDocument), example (demo, read only),
//   go(hash) (build hashes with spacesHash), refresh() (read the document and the queue again).
// Words: strings-knowledge.ts.
//
// Read: GET /api/spaces/<space>/profile (every block with the state the server computed), GET …/documents (the
// route's own search by words, kind, author and status, 20 rows a page and "Show more" for the next; every disputed row,
// for the blocks they contradict), GET …/documents/<id> (the titles of the documents a proposal cites), GET /api/flows (the
// steps held for a block). The owner's gestures, through the routes only (knowledge-source.ts): a block confirmed,
// declined or written with the `rev` the page shows (an older one is refused 409 in the server's words, and the block
// is read again); a note added; a file added. In the example, every gesture is disabled.
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  AltaError, kindTitle, type DocumentQuery, type DocumentRow, type DocumentStatus, type HeldRow, type KnowledgeSource, type KnowledgeTitles, type ProfileBlock, type SpaceProfile,
} from "@altasystem/ui-core";
import { flowsHash, spacesHash } from "../chrome/pages";
import { textIn, type Lang } from "../i18n/strings";
import type { SpaceProps } from "./props";
import { t } from "./strings-knowledge";
import { knowledgeSourceOf } from "./knowledge-source";
import { KnowledgeMeaning } from "./KnowledgeMeaning";
import { blockGestures, blockLook, disputing, heldFor } from "./knowledge-model";
import { agentTitle, authorTitle, chartTitle, dayOf, Refused, StatusMark, useSend, whoWords } from "./knowledge-parts";
import "./knowledge.css";

const STATUSES: DocumentStatus[] = ["disputed", "stale", "replaced"];
/** The rows of one page of the documents (the route's most). */
const PAGE_N = 20;

/** Every row of a search, page after page (the disputed documents: few, and each one is shown under its block). */
async function allPages(source: SpaceProps["source"], space: string, q: DocumentQuery): Promise<DocumentRow[]> {
  const rows: DocumentRow[] = [];
  for (let from: number | undefined = 0; from !== undefined;) {
    const p = await source.documentPage(space, { ...q, n: PAGE_N, from });
    rows.push(...p.rows);
    from = p.next;
  }
  return rows;
}

export function KnowledgeTab(p: SpaceProps) {
  const { lang, source, space, example } = p;
  const writes = useMemo(() => knowledgeSourceOf(source), [source]);
  const [profile, setProfile] = useState<SpaceProfile>();
  const [failed, setFailed] = useState<string>();
  const [disputed, setDisputed] = useState<DocumentRow[]>([]);
  const [held, setHeld] = useState<HeldRow[]>([]);
  const [titles, setTitles] = useState<Record<string, string>>({});
  const [n, setN] = useState(0);
  const again = useCallback(() => setN(x => x + 1), []);
  useEffect(() => {
    let gone = false;
    source.profile(space.id).then(pr => {
      if (gone) return;
      setProfile(pr); setFailed(undefined);
      // The titles of the documents the proposals cite (8 at most per block), each read by its id.
      const cited = [...new Set(Object.values(pr.blocks).flatMap(b => b.proposed?.from ?? []))];
      Promise.all(cited.map(id => source.document(space.id, id).then(d => [id, d.header.title] as const, () => undefined)))
        .then(r => { if (!gone) setTitles(Object.fromEntries(r.filter(x => x !== undefined))); });
    }, e => { if (!gone) setFailed(e instanceof AltaError ? e.code : String(e)); });
    allPages(source, space.id, { status: "disputed" }).then(r => { if (!gone) setDisputed(r); }, () => { if (!gone) setDisputed([]); });
    writes.held(space.id).then(r => { if (!gone) setHeld(r); }, () => { if (!gone) setHeld([]); });
    return () => { gone = true; };
  }, [source, writes, space.id, n]);
  const changed = () => { again(); p.refresh(); };
  return (
    <section className="kn" aria-label={t(lang, "title")}>
      <p className="lead kn-lead">{t(lang, "lead")}</p>
      {example && <p className="notice" role="note" data-part="example">{t(lang, "example")}</p>}
      <section className="kn-profile" aria-labelledby="kn-profile-title">
        <h2 id="kn-profile-title" className="kn-h2">{t(lang, "profile.title")}</h2>
        {failed ? <p className="notice" role="alert">{t(lang, "failed", { error: failed })}</p>
          : !profile ? <p aria-busy="true">{t(lang, "loading")}</p>
          : Object.keys(profile.blocks).length === 0 ? <p className="kn-muted">{t(lang, "profile.empty")}</p>
          : (
            <ul className="kn-blocks">
              {Object.values(profile.blocks).map(b => (
                <li key={b.key} data-block={b.key}>
                  <BlockRow lang={lang} space={space.id} block={b} writes={writes} example={example} names={profile.titles} titles={titles}
                    disputed={disputing(disputed, b.key)} held={heldFor(held, b.key)} changed={changed} />
                </li>
              ))}
            </ul>
          )}
      </section>
      <Documents {...p} writes={writes} blocks={profile ? Object.values(profile.blocks) : []} changed={changed} n={n} />
    </section>
  );
}

export const docHash = (space: string, id: string) => spacesHash({ view: "space", space, tab: "knowledge", doc: id });

/** One block of the profile with the owner's gestures; the decision of a block (decisions-view.tsx) shows it too. */
export function BlockRow({ lang, space, block: b, writes, example, names, titles, disputed, held, changed }: {
  lang: Lang; space: string; block: ProfileBlock; writes: KnowledgeSource; example: boolean; names: KnowledgeTitles; titles: Record<string, string>;
  disputed: DocumentRow[]; held: HeldRow[]; changed(): void;
}) {
  const look = blockLook(b);
  const can = blockGestures(b, disputed.length > 0);
  const title = textIn(b.title, lang);
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");
  const [done, setDone] = useState<string>();
  const { busy, refused, send, clear } = useSend();
  const act = async (g: "confirm" | "decline", word: string) => {
    setDone(undefined);
    const r = await send(() => writes.gesture(space, b.key, { do: g, rev: b.rev }));
    if (r.ok) setDone(word);
    // A lost race (StaleRev) or any refusal: the block is read again as it is now, the refusal stays shown.
    changed();
  };
  const startEdit = () => { clear(); setDone(undefined); setText(b.proposed?.text ?? b.confirmed?.text ?? ""); setEditing(true); };
  const save = async (e: FormEvent) => {
    e.preventDefault();
    const r = await send(() => writes.gesture(space, b.key, { do: "write", rev: b.rev, text }));
    if (r.ok) { setEditing(false); setDone(t(lang, "done.written", { title })); }
    changed();
  };
  const by = (x: { by: string; agent?: string; at: string }) => (x.agent ? t(lang, "block.proposedByAgent", { by: authorTitle(x.by, names, lang), agent: agentTitle(x.by, x.agent, names, lang), date: dayOf(x.at, lang) }) : t(lang, "block.proposedBy", { by: authorTitle(x.by, names, lang), date: dayOf(x.at, lang) }));
  return (
    <article className="kn-block" data-look={look} data-state={b.state} aria-labelledby={`kn-b-${b.key}`}>
      <header className="kn-block-head">
        <span className="kn-dot" data-look={look} aria-hidden="true" />
        <h3 id={`kn-b-${b.key}`} className="kn-block-title">{title}</h3>
        <span className="kn-tag">{b.scope === "space" ? t(lang, "block.scope.space") : t(lang, "block.scope.chart", { chart: chartTitle(b.key.split("/")[0], names, lang) })}</span>
        <span className="kn-state" data-part="state">{t(lang, `block.state.${look}`)}</span>
      </header>
      <div className="kn-block-body">
        {look === "unsealed" && (
          <>
            <p className="kn-warn" role="note" data-part="unsealed">{t(lang, "block.unsealed")}</p>
            {b.confirmed && <Text label={t(lang, "block.unsealedText")} text={b.confirmed.text} part="file-text" />}
          </>
        )}
        {(look === "confirmed" || look === "change") && b.confirmed && (
          look === "change"
            ? <div className="kn-change" data-part="change">
                <Text label={t(lang, "block.confirmedText")} text={b.confirmed.text} meta={t(lang, "block.confirmedOn", { date: dayOf(b.confirmed.at, lang) })} part="confirmed" />
                {b.proposed && <Text label={t(lang, "block.proposedText")} text={b.proposed.text} meta={by(b.proposed)} part="proposed" fresh />}
              </div>
            : <Text text={b.confirmed.text} meta={t(lang, "block.confirmedOn", { date: dayOf(b.confirmed.at, lang) })} part="confirmed" />
        )}
        {(look === "proposed" || look === "unsealed") && b.proposed && <Text label={look === "unsealed" ? t(lang, "block.proposedText") : undefined} text={b.proposed.text} meta={by(b.proposed)} part="proposed" fresh />}
        {b.proposed?.why && <p className="kn-why" data-part="why">{t(lang, "block.why", { why: b.proposed.why })}</p>}
        {b.proposed?.from?.length ? (
          <p className="kn-from" data-part="from">{t(lang, "block.from")} · {b.proposed.from.map((id, i) => <span key={id}>{i > 0 && ", "}<a className="link" href={docHash(space, id)}>{titles[id] ?? id}</a></span>)}</p>
        ) : null}
        {look === "empty" && <p className="kn-ask" data-part="ask">{b.ask ? t(lang, "block.ask", { ask: textIn(b.ask, lang) }) : b.hint ? textIn(b.hint, lang) : ""}</p>}
        {b.declined && <p className="kn-muted" data-part="declined">{t(lang, "block.declined", { by: authorTitle(b.declined.by, names, lang), date: dayOf(b.declined.at, lang) })}</p>}
        {b.reason === "NoDeclarer" && <p className="kn-muted" data-part="no-declarer">{t(lang, "block.noDeclarer")}</p>}
        {disputed.length > 0 && (
          <p className="kn-disputed" data-part="disputed">{t(lang, "block.disputed")} · {disputed.map((d, i) => <span key={d.id}>{i > 0 && ", "}<a className="link" href={docHash(space, d.id)}>{d.title}</a></span>)}</p>
        )}
        {held.length > 0 && (
          <div className="kn-held" data-part="held">
            <span className="kn-label">{t(lang, "block.held")}</span>
            <ul>{held.map(h => <li key={`${h.run}/${h.key}`}><a className="link" href={flowsHash({ flow: h.flow, run: h.run })}>{t(lang, "block.heldRow", { flow: textIn(h.flowTitle, lang), step: textIn(h.title, lang) })}</a></li>)}</ul>
          </div>
        )}
        {b.declared.length > 0 && <p className="kn-muted kn-small">{t(lang, "block.declared", { charts: b.declared.map(x => chartTitle(x, names, lang)).join(", ") })}</p>}
        {editing ? (
          <form className="spaces-form kn-edit" onSubmit={save}>
            <label className="spaces-field">
              <span className="spaces-label">{t(lang, "edit.label", { title })}</span>
              <textarea name="text" rows={4} value={text} maxLength={b.max} onChange={e => setText(e.target.value)} required />
              <span className="spaces-hint">{t(lang, "edit.note")} {t(lang, "block.max", { max: b.max })}</span>
            </label>
            <Refused lang={lang} e={refused} />
            <div className="spaces-form-acts">
              <button type="submit" className="spaces-button spaces-primary" disabled={busy || example}>{busy ? t(lang, "act.sending") : t(lang, "act.save")}</button>
              <button type="button" className="spaces-button" onClick={() => { setEditing(false); clear(); }}>{t(lang, "act.cancel")}</button>
            </div>
          </form>
        ) : (
          <>
            <Refused lang={lang} e={refused} />
            {done && <p className="kn-done" role="status" data-part="done">{done}</p>}
            <div className="kn-acts">
              {can.confirm && <button type="button" className="spaces-button spaces-primary" disabled={busy || example} onClick={() => act("confirm", t(lang, "done.confirmed", { title }))}>{t(lang, "act.confirm")}</button>}
              {can.decline && <button type="button" className="spaces-button" disabled={busy || example} onClick={() => act("decline", b.proposed ? t(lang, "done.declined", { title }) : t(lang, "done.kept", { title }))}>{b.proposed ? t(lang, "act.decline") : t(lang, "act.keep")}</button>}
              <button type="button" className="spaces-link" disabled={busy || example} onClick={startEdit}>{look === "empty" ? t(lang, "act.write") : t(lang, "act.edit")}</button>
            </div>
          </>
        )}
      </div>
    </article>
  );
}

function Text({ label, text, meta, part, fresh }: { label?: string; text: string; meta?: string; part: string; fresh?: boolean }) {
  return (
    <div className="kn-text" data-part={part} data-fresh={fresh || undefined}>
      {label && <span className="kn-label">{label}</span>}
      <p className="kn-text-body">{text}</p>
      {meta && <span className="kn-meta">{meta}</span>}
    </div>
  );
}

// ---------------------------------------------------------------- the documents

type Open = "note" | "file" | undefined;

function Documents({ lang, source, space, example, writes, blocks, changed, n, client, refresh }: SpaceProps & { writes: KnowledgeSource; blocks: ProfileBlock[]; changed(): void; n: number }) {
  const [q, setQ] = useState("");
  const [query, setQuery] = useState<DocumentQuery>({});
  const [page, setPage] = useState<{ rows: DocumentRow[]; total: number; next?: number; titles: KnowledgeTitles }>();
  const [more, setMore] = useState(false);
  const [choices, setChoices] = useState<{ kinds: string[]; by: string[] }>({ kinds: [], by: [] });
  const [failed, setFailed] = useState<string>();
  const [open, setOpen] = useState<Open>();
  const [done, setDone] = useState<{ text: string; id: string }>();
  // The first page of a search; the filters' choices are the kinds and authors of every document of the space.
  useEffect(() => {
    let gone = false;
    source.documentPage(space.id, { ...query, n: PAGE_N }).then(r => {
      if (gone) return;
      setPage({ rows: r.rows, total: r.total, next: r.next, titles: r.titles }); setChoices(r.choices); setFailed(undefined);
    }, e => { if (!gone) setFailed(e instanceof AltaError ? e.code : String(e)); });
    return () => { gone = true; };
  }, [source, space.id, query, n]);
  // The next page, added under the rows already shown.
  const showMore = () => {
    if (page?.next === undefined || more) return;
    setMore(true);
    source.documentPage(space.id, { ...query, n: PAGE_N, from: page.next })
      .then(r => setPage(x => (x ? { rows: [...x.rows, ...r.rows], total: r.total, next: r.next, titles: r.titles } : x)), e => setFailed(e instanceof AltaError ? e.code : String(e)))
      .finally(() => setMore(false));
  };
  const shown = page?.rows, names = page?.titles;
  const counts = space.knowledge?.documents;
  const search = (e: FormEvent) => { e.preventDefault(); setQuery(x => ({ ...x, q: q.trim() || undefined })); };
  const added = (text: string, id: string) => { setOpen(undefined); setDone({ text, id }); changed(); };
  return (
    <section className="kn-docs" aria-labelledby="kn-docs-title">
      <div className="kn-docs-head">
        <div>
          <h2 id="kn-docs-title" className="kn-h2">{t(lang, "docs.title")}</h2>
          {counts && <p className="kn-muted kn-small" data-part="counts">{t(lang, "docs.count", { total: counts.total, disputed: counts.disputed, stale: counts.stale })}</p>}
        </div>
        <span className="kn-acts">
          <button type="button" className="spaces-button" disabled={example} onClick={() => { setDone(undefined); setOpen("note"); }}>{t(lang, "docs.addNote")}</button>
          <button type="button" className="spaces-button" disabled={example} onClick={() => { setDone(undefined); setOpen("file"); }}>{t(lang, "docs.addFile")}</button>
        </span>
      </div>
      {done && <p className="notice spaces-done" role="status" data-part="added">{done.text} <a className="link link-strong" href={docHash(space.id, done.id)}>{t(lang, "open")}</a></p>}
      {open === "note" && <AddNote lang={lang} space={space.id} writes={writes} blocks={blocks} onCancel={() => setOpen(undefined)} onDone={id => added(t(lang, "note.done"), id)} />}
      {open === "file" && <AddFile lang={lang} space={space.id} writes={writes} onCancel={() => setOpen(undefined)} onDone={id => added(t(lang, "file.done"), id)} />}
      <form className="kn-search" role="search" onSubmit={search}>
        <label className="spaces-field kn-q">
          <span className="spaces-label">{t(lang, space.knowledge?.search === "meaning" ? "docs.searchMeaning" : "docs.search")}</span>
          <input name="q" type="search" value={q} autoComplete="off" maxLength={200} onChange={e => setQ(e.target.value)} />
        </label>
        <button type="submit" className="spaces-button">{t(lang, "docs.searchGo")}</button>
        <div className="kn-filters">
        <label className="spaces-field">
          <span className="spaces-label">{t(lang, "docs.kind")}</span>
          <select name="kind" value={query.kind ?? ""} onChange={e => setQuery(x => ({ ...x, kind: e.target.value || undefined }))}>
            <option value="">{t(lang, "docs.any")}</option>
            {choices.kinds.map(k => <option key={k} value={k}>{names ? kindTitle(k, names, lang) : k}</option>)}
          </select>
        </label>
        <label className="spaces-field">
          <span className="spaces-label">{t(lang, "docs.by")}</span>
          <select name="by" value={query.by ?? ""} onChange={e => setQuery(x => ({ ...x, by: e.target.value || undefined }))}>
            <option value="">{t(lang, "docs.any")}</option>
            {choices.by.map(k => <option key={k} value={k}>{names ? authorTitle(k, names, lang) : k}</option>)}
          </select>
        </label>
        <label className="spaces-field">
          <span className="spaces-label">{t(lang, "docs.status")}</span>
          <select name="status" value={query.status ?? ""} onChange={e => setQuery(x => ({ ...x, status: (e.target.value || undefined) as DocumentStatus | undefined }))}>
            <option value="">{t(lang, "docs.status.current")}</option>
            {STATUSES.map(s => <option key={s} value={s}>{t(lang, `docs.status.${s}`)}</option>)}
          </select>
        </label>
        </div>
      </form>
      <p className="spaces-hint">{t(lang, "docs.searchHint")}</p>
      <KnowledgeMeaning lang={lang} space={space} example={example} client={client} refresh={refresh} />
      {failed ? <Refused lang={lang} e={new AltaError(0, failed)} />
        : !shown || !names ? <p aria-busy="true">{t(lang, "loading")}</p>
        : shown.length === 0 ? <p className="kn-muted" data-part="no-docs">{query.q ? t(lang, "docs.noneFound") : t(lang, "docs.none")}</p>
        : (
          <>
            <ul className="kn-rows">
              {shown.map(r => (
                <li key={r.id} data-doc={r.id} data-status={r.status}>
                  <a className="kn-row" href={docHash(space.id, r.id)}>
                    <span className="kn-row-title">{r.title}</span>
                    <StatusMark lang={lang} status={r.status} confirmed={r.confirmed} />
                    <span className="kn-row-meta">{kindTitle(r.kind, names, lang)} · {whoWords(r, names, lang)} · {dayOf(r.at, lang)}{r.found === "meaning" && <> · <span data-part="found">{t(lang, "found.meaning")}</span></>}</span>
                    {r.excerpt && <span className="kn-row-excerpt">{r.excerpt}</span>}
                  </a>
                </li>
              ))}
            </ul>
            <p className="kn-muted kn-small" data-part="shown">{t(lang, "docs.shown", { n: shown.length, total: page?.total ?? shown.length })}</p>
            {page?.next !== undefined && (
              <button type="button" className="spaces-button" data-part="more" disabled={more} aria-busy={more} onClick={showMore}>{t(lang, "docs.more", { n: Math.min(PAGE_N, (page.total ?? 0) - shown.length) })}</button>
            )}
          </>
        )}
    </section>
  );
}

function AddNote({ lang, space, writes, blocks, onCancel, onDone }: { lang: Lang; space: string; writes: KnowledgeSource; blocks: ProfileBlock[]; onCancel(): void; onDone(id: string): void }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [about, setAbout] = useState<string[]>([]);
  const { busy, refused, send } = useSend();
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const r = await send(() => writes.note(space, { title, body, about }));
    if (r.ok) onDone(r.value);
  };
  return (
    <section className="spaces-panel kn-panel" aria-label={t(lang, "note.title")}>
      <h3 className="spaces-panel-title">{t(lang, "note.title")}</h3>
      <p className="spaces-panel-lead">{t(lang, "note.lead")}</p>
      <form className="spaces-form" onSubmit={submit}>
        <label className="spaces-field">
          <span className="spaces-label">{t(lang, "note.name")}</span>
          <input name="title" type="text" value={title} maxLength={120} autoComplete="off" onChange={e => setTitle(e.target.value)} required />
        </label>
        <label className="spaces-field">
          <span className="spaces-label">{t(lang, "note.body")}</span>
          <textarea name="body" rows={6} value={body} onChange={e => setBody(e.target.value)} required />
        </label>
        {blocks.length > 0 && (
          <fieldset className="spaces-field spaces-choice">
            <legend className="spaces-label">{t(lang, "note.about")}</legend>
            {blocks.slice(0, 24).map(b => (
              <label key={b.key}><input type="checkbox" name="about" value={b.key} checked={about.includes(b.key)} disabled={!about.includes(b.key) && about.length >= 8}
                onChange={e => setAbout(x => (e.target.checked ? [...x, b.key] : x.filter(k => k !== b.key)))} /> {textIn(b.title, lang)}</label>
            ))}
          </fieldset>
        )}
        <Refused lang={lang} e={refused} />
        <div className="spaces-form-acts">
          <button type="submit" className="spaces-button spaces-primary" disabled={busy}>{busy ? t(lang, "act.sending") : t(lang, "note.submit")}</button>
          <button type="button" className="spaces-button" onClick={onCancel}>{t(lang, "act.cancel")}</button>
        </div>
      </form>
    </section>
  );
}

const ACCEPT = ".pdf,.png,.jpg,.webp,.txt,.md,.csv";

function AddFile({ lang, space, writes, onCancel, onDone }: { lang: Lang; space: string; writes: KnowledgeSource; onCancel(): void; onDone(id: string): void }) {
  const [file, setFile] = useState<File>();
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const { busy, refused, send } = useSend();
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!file) return;
    const r = await send(() => writes.file(space, { name: file.name, bytes: file, ...(title.trim() ? { title: title.trim() } : {}), ...(note.trim() ? { note: note.trim() } : {}) }));
    if (r.ok) onDone(r.value);
  };
  return (
    <section className="spaces-panel kn-panel" aria-label={t(lang, "file.title")}>
      <h3 className="spaces-panel-title">{t(lang, "file.title")}</h3>
      <p className="spaces-panel-lead">{t(lang, "file.lead")}</p>
      <form className="spaces-form" onSubmit={submit}>
        <label className="spaces-field">
          <span className="spaces-label">{t(lang, "file.pick")}</span>
          <input name="file" type="file" accept={ACCEPT} onChange={e => setFile(e.target.files?.[0])} required />
        </label>
        <label className="spaces-field">
          <span className="spaces-label">{t(lang, "file.name")}</span>
          <input name="title" type="text" value={title} maxLength={120} autoComplete="off" onChange={e => setTitle(e.target.value)} />
        </label>
        <label className="spaces-field">
          <span className="spaces-label">{t(lang, "file.note")}</span>
          <textarea name="note" rows={3} value={note} maxLength={2000} onChange={e => setNote(e.target.value)} />
        </label>
        <Refused lang={lang} e={refused} />
        <div className="spaces-form-acts">
          <button type="submit" className="spaces-button spaces-primary" disabled={busy || !file}>{busy ? t(lang, "act.sending") : t(lang, "file.submit")}</button>
          <button type="button" className="spaces-button" onClick={onCancel}>{t(lang, "act.cancel")}</button>
        </div>
      </form>
    </section>
  );
}
