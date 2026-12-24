// The books of a skill to make: files sent, a folder of the computer, titles for Alta Library; then the flow that makes
// the skill, started from here and followed on its own page. The draft keeps what is given (POST …/sources).
import { useEffect, useRef, useState } from "react";
import type { AgentDraftSkill, AgentDraftView, AgentSources } from "@altasystem/ui-core";
import { flowsHash, spacesHash } from "../chrome/pages";
import type { Lang } from "../i18n/strings";
import { drafts, flows, LEARN_CHART, LEARN_FLOW } from "./source";
import { t } from "./strings";

const wordsOfError = (e: unknown) => { const x = e as { reason?: string; message?: string }; return x?.message || x?.reason || "?"; };

export function Books({ lang, draft, skill, onChange }: { lang: Lang; draft: AgentDraftView; skill: AgentDraftSkill; onChange(d: AgentDraftView): void }) {
  const subject = String(skill.title), s = skill.sources ?? {};
  const shown = skill.person ? t(lang, "books.of", { subject, person: skill.person }) : subject;
  const [path, setPath] = useState("");
  const [titles, setTitles] = useState(s.books ?? "");
  const [busy, setBusy] = useState<string>();
  const [refused, setRefused] = useState<string>();
  const [missing, setMissing] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  // Said before anything is chosen: without the chart that brings the flow, no way below leads to a skill.
  useEffect(() => { let on = true; flows.flow(LEARN_FLOW).then(() => { if (on) setMissing(false); }, e => { if (on && (e as { status?: number }).status === 404) setMissing(true); }); return () => { on = false; }; }, []);
  const keep = async (x: AgentSources) => {
    setRefused(undefined);
    try { onChange(await drafts.sources(draft.id, subject, x)); return true; }
    catch (e) { setRefused((e as { reason?: string }).reason === "NoFolder" ? t(lang, "books.NoFolder") : t(lang, "books.refused", { error: wordsOfError(e) })); return false; }
  };
  const send = async (files: File[]) => {
    const sent = [...(s.copies ?? [])];
    try { for (const f of files) { setBusy(t(lang, "books.sending", { name: f.name })); sent.push(await flows.upload(f)); } await keep({ copies: sent }); }
    catch (e) { setRefused(t(lang, "books.refused", { error: wordsOfError(e) })); }
    setBusy(undefined);
  };
  const pick = async () => { try { const p = await drafts.pickFolder(); if (p) await keep({ folder: p }); } catch (e) { setRefused(t(lang, "books.refused", { error: wordsOfError(e) })); } };
  const learn = async () => {
    setBusy("learn"); setRefused(undefined);
    try {
      const run = await flows.start(LEARN_FLOW, { title: shown, inputs: {
        topic: subject, ...(skill.person ? { person: skill.person } : {}), ...(skill.summary ? { lens: skill.summary } : {}),
        ...(s.copies?.length ? { copies: s.copies } : {}), ...(s.folder ? { folder: s.folder } : {}), ...(s.books?.trim() ? { books: s.books } : {}),
      } });
      await keep({ run: run.id });
    } catch (e) { if ((e as { status?: number }).status === 404) setMissing(true); else setRefused(t(lang, "learn.failed", { error: wordsOfError(e) })); }
    setBusy(undefined);
  };
  return (
    <section className="agent-books" aria-label={t(lang, "books.title", { subject: shown })} data-part="books">
      <h2>{t(lang, "books.title", { subject: shown })}</h2>
      {s.run ? (
        <p>{t(lang, "learn.going")} <a className="link link-strong" href={flowsHash({ flow: LEARN_FLOW, run: s.run, tab: "graph" })}>{t(lang, "learn.follow")}</a></p>
      ) : (
        <>
          <p>{t(lang, missing ? "books.leadMissing" : "books.lead")}</p>
          {missing && <p role="status" data-part="missing">{t(lang, "learn.missing")} <a className="link link-strong" href={spacesHash({ view: "add", space: draft.space, chart: LEARN_CHART })}>{t(lang, "learn.add")}</a></p>}
          <div className="agent-books-way" data-way="files">
            <b>{t(lang, "books.files")}</b><small>{s.copies?.length ? t(lang, s.copies.length === 1 ? "books.sentOne" : "books.sent", { n: s.copies.length }) : t(lang, "books.filesNote")}</small>
            <input ref={input} type="file" multiple hidden accept=".epub,.pdf,.docx,.txt" onChange={e => { const f = [...(e.target.files ?? [])]; e.target.value = ""; if (f.length) void send(f); }} />
            <button type="button" className="spaces-button" disabled={!!busy} onClick={() => input.current?.click()}>{t(lang, "books.pick")}</button>
          </div>
          <div className="agent-books-way" data-way="folder">
            <b>{t(lang, "books.folder")}</b><small>{s.folder ? <code>{s.folder}</code> : t(lang, "books.folderNote")}</small>
            {s.folder ? <button type="button" className="spaces-button" onClick={() => void keep({ folder: "" })}>{t(lang, "books.unlink")}</button>
              : draft.canPick ? <button type="button" className="spaces-button" onClick={() => void pick()}>{t(lang, "books.pick")}</button>
              : <form onSubmit={e => { e.preventDefault(); void keep({ folder: path.trim() }); }}>
                  <input type="text" value={path} spellCheck={false} aria-label={t(lang, "books.folder")} placeholder={t(lang, "books.folderPath")} onChange={e => setPath(e.target.value)} />
                  <button type="submit" className="spaces-button" disabled={!path.trim()}>{t(lang, "books.link")}</button>
                </form>}
          </div>
          {!missing && <div className="agent-books-way" data-way="library">
            <b>{t(lang, "books.library")}</b><small>{t(lang, "books.libraryNote")}</small>
            <form onSubmit={e => { e.preventDefault(); void keep({ books: titles }); }}>
              <textarea rows={2} value={titles} aria-label={t(lang, "books.libraryField")} placeholder={t(lang, "books.libraryField")} onChange={e => setTitles(e.target.value)} />
              <button type="submit" className="spaces-button" disabled={titles === (s.books ?? "")}>{t(lang, titles && titles === s.books ? "books.kept" : "books.keep")}</button>
            </form>
          </div>}
          {busy && busy !== "learn" && <p role="status">{busy}</p>}
          {!missing && <button type="button" className="spaces-button" data-part="learn" disabled={!!busy} onClick={() => void learn()}>{t(lang, "learn")}</button>}
          <p className="agent-panel-note">{t(lang, "learn.note")}</p>
        </>
      )}
      {refused && <p className="spaces-refused" role="alert">{refused}</p>}
    </section>
  );
}
