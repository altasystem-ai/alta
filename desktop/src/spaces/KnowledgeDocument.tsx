// One document of a space's knowledge, open: its header, its status, its text.
//
// Routes served: `#spaces/<space>/knowledge/<document id>` (SpacesRoute { view: "space", tab: "knowledge", doc }).
// Props (props.ts SpaceProps, and): doc (the document's id, decoded).
//   source.document(space.id, doc) reads it (GET /api/spaces/<space>/documents/<id>).
// Words: strings-knowledge.ts.
//
// The text is Markdown, rendered as text nodes only (knowledge-model.ts markdownBlocks): nothing of it becomes markup.
// A file the owner added is read with the token (GET …?file=1) and opened from the page's own memory. The owner's
// gestures are the route's (POST …/documents/<id> { do }): confirm, take back, mark out of date, remove (after a
// second yes). The server's refusal is shown as written; in the example every gesture is disabled.
import { useEffect, useMemo, useState } from "react";
import { AltaError, kindTitle, type DocumentGesture, type DocumentView } from "@altasystem/ui-core";
import { spacesHash } from "../chrome/pages";
import type { Lang } from "../i18n/strings";
import type { SpaceProps } from "./props";
import { t, type Key } from "./strings-knowledge";
import { knowledgeSourceOf } from "./knowledge-source";
import { blockTitle, dayOf, MarkdownText, Refused, StatusMark, useSend, whoWords } from "./knowledge-parts";
import "./knowledge.css";

const DOC_ID = /^d-[0-9]{8}-[a-z0-9]{6}$/;

export function KnowledgeDocument({ lang, doc, source, space, example, go, refresh }: SpaceProps & { doc: string }) {
  const writes = useMemo(() => knowledgeSourceOf(source), [source]);
  const [view, setView] = useState<DocumentView>();
  const [failed, setFailed] = useState<unknown>();
  const [done, setDone] = useState<string>();
  const [asking, setAsking] = useState(false);
  const { busy, refused, send } = useSend();
  const tab = spacesHash({ view: "space", space: space.id, tab: "knowledge" });
  const docLink = (id: string) => spacesHash({ view: "space", space: space.id, tab: "knowledge", doc: id });
  useEffect(() => {
    let gone = false;
    setView(undefined); setFailed(undefined);
    source.document(space.id, doc).then(v => { if (!gone) setView(v); }, e => { if (!gone) setFailed(e); });
    return () => { gone = true; };
  }, [source, space.id, doc]);
  const act = async (g: DocumentGesture) => {
    setDone(undefined); setAsking(false);
    const r = await send(() => writes.documentGesture(space.id, doc, g));
    if (!r.ok) return;
    refresh();
    if (g === "remove") { go(tab); return; }
    if (r.value) setView(r.value);
    setDone(t(lang, `doc.done.${g}` as Key));
  };
  /** The file goes to the downloads, under its own name: a window of the app opens no page of a file. */
  const saveFile = async (name: string) => {
    const r = await send(() => writes.fileOf(space.id, doc));
    if (r.ok) { const url = URL.createObjectURL(r.value); Object.assign(document.createElement("a"), { href: url, download: name }).click(); setTimeout(() => URL.revokeObjectURL(url), 60_000); }
  };
  const back = <p className="kn-back"><a className="link" href={tab}>← {t(lang, "doc.back")}</a></p>;
  if (failed !== undefined) return <section className="kn kn-doc">{back}<p className="notice" role="alert">{t(lang, "doc.failed", { error: failed instanceof AltaError ? failed.code : String(failed) })}</p></section>;
  if (!view) return <section className="kn kn-doc">{back}<p aria-busy="true">{t(lang, "doc.loading")}</p></section>;
  const h = view.header;
  const ref = (x: string) => (DOC_ID.test(x) ? <a className="link" href={docLink(x)}>{x}</a> : <span>{blockTitle(x, view.titles, lang)}</span>);
  return (
    <article className="kn kn-doc" data-doc={h.id} data-status={view.status} aria-labelledby="kn-doc-title">
      {back}
      {example && <p className="notice" role="note" data-part="example">{t(lang, "example")}</p>}
      <header className="kn-doc-head">
        <h2 id="kn-doc-title" className="kn-doc-title">{h.title}</h2>
        <StatusMark lang={lang} status={view.status} confirmed={h.confirmed} />
      </header>
      <dl className="spaces-rows kn-doc-rows">
        <div><dt>{t(lang, "doc.written")}</dt><dd data-part="who">{whoWords(h, view.titles, lang)} · {dayOf(h.at, lang)}</dd></div>
        <div><dt>{t(lang, "doc.kind")}</dt><dd data-part="kind">{kindTitle(h.kind, view.titles, lang)}</dd></div>
        <div><dt>{t(lang, "doc.state")}</dt><dd data-part="status">{t(lang, `doc.status.${view.status}`)} · {h.confirmed ? t(lang, "doc.confirmed") : t(lang, "doc.notConfirmed")}</dd></div>
        {h.about?.length ? <div><dt>{t(lang, "doc.about")}</dt><dd data-part="about">{h.about.map(k => blockTitle(k, view.titles, lang)).join(", ")}</dd></div> : null}
        {h.supersedes && <div><dt>{t(lang, "doc.supersedes")}</dt><dd data-part="supersedes">{ref(h.supersedes)}</dd></div>}
        {h.disputes && <div><dt>{t(lang, "doc.disputes")}</dt><dd data-part="disputes">{ref(h.disputes)}</dd></div>}
        {h.thread && <div><dt>{t(lang, "doc.thread")}</dt><dd><a className="link" href={spacesHash({ view: "space", space: space.id, tab: "threads", thread: h.thread })}>{t(lang, "doc.threadOpen")}</a></dd></div>}
        {h.run && <div><dt>{t(lang, "doc.run")}</dt><dd>{h.run}</dd></div>}
        <div><dt>{t(lang, "doc.id")}</dt><dd className="kn-mono">{h.id}</dd></div>
        {h.file && <div><dt>{t(lang, "doc.file")}</dt><dd><button type="button" className="spaces-link" onClick={() => void saveFile(h.file!.slice(6))} disabled={busy || example}>{t(lang, "doc.fileSave")}</button> <span className="kn-muted kn-mono">{h.file.slice(6)}</span></dd></div>}
      </dl>
      <section className="kn-doc-body" aria-label={t(lang, "doc.text")} data-part="body">
        <MarkdownText text={view.body} />
      </section>
      <Refused lang={lang} e={refused} />
      {done && <p className="kn-done" role="status" data-part="done">{done}</p>}
      {asking ? (
        <div className="spaces-panel kn-panel" data-part="remove-ask">
          <p>{t(lang, "doc.removeAsk")}</p>
          <div className="spaces-form-acts">
            <button type="button" className="spaces-button spaces-danger" disabled={busy || example} onClick={() => act("remove")}>{t(lang, "doc.removeYes")}</button>
            <button type="button" className="spaces-button" onClick={() => setAsking(false)}>{t(lang, "doc.removeNo")}</button>
          </div>
        </div>
      ) : (
        <DocActs lang={lang} confirmed={h.confirmed} disabled={busy || example} act={act} ask={() => setAsking(true)} />
      )}
    </article>
  );
}

function DocActs({ lang, confirmed, disabled, act, ask }: { lang: Lang; confirmed: boolean; disabled: boolean; act(g: DocumentGesture): void; ask(): void }) {
  return (
    <div className="kn-acts kn-doc-acts">
      {confirmed
        ? <button type="button" className="spaces-button" disabled={disabled} onClick={() => act("unconfirm")}>{t(lang, "doc.act.unconfirm")}</button>
        : <button type="button" className="spaces-button spaces-primary" disabled={disabled} onClick={() => act("confirm")}>{t(lang, "doc.act.confirm")}</button>}
      <button type="button" className="spaces-button" disabled={disabled} onClick={() => act("stale")}>{t(lang, "doc.act.stale")}</button>
      <button type="button" className="spaces-link" disabled={disabled} onClick={ask}>{t(lang, "doc.act.remove")}</button>
    </div>
  );
}
