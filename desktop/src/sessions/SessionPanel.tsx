// The panel on the right of an open session: what the session makes, in tabs. "Changes" when its folder is a git
// repository (the files of GET /api/sessions/<id>/changes with their counts; a file picked shows its patch, read with
// `?file=` and drawn as a unified diff; both are read again when a turn ends), else "Files" when its steps name files
// it wrote, and "Plan" (the session's plan with the status of each entry, as the stream sends it). The session page
// shows the panel only when one of these has something, and folds it (the choice is kept for this window).
import { useEffect, useId, useState } from "react";
import { parsePatch, writtenPaths, type PatchHunk, type SessionChanges, type SessionLive, type SessionsSource } from "@altasystem/ui-core";
import type { Lang } from "../i18n/strings";
import { refusedWords } from "./NewSession";
import { Icon } from "./parts";
import { t } from "./strings";

const FOLDED = "alta-os.session-panel";
export const panelFolded = (): boolean => { try { return globalThis.localStorage?.getItem(FOLDED) === "folded"; } catch { return false; } };
export const foldPanel = (folded: boolean) => { try { if (folded) localStorage.setItem(FOLDED, "folded"); else localStorage.removeItem(FOLDED); } catch { /* storage off: the page keeps it */ } };

type Tab = "changes" | "files" | "plan";

/** A patch as a unified diff: each line with its number, a sign, its text. */
export function Diff({ lang, hunks }: { lang: Lang; hunks: readonly PatchHunk[] }) {
  return (
    <div className="session-diff" data-part="diff">
      {hunks.map((h, i) => (
        <div key={i} className="session-hunk" role="group" aria-label={h.at}>
          {i > 0 && <div className="session-hunk-gap" aria-hidden="true">⋯</div>}
          {h.lines.map((l, j) => (
            <div key={j} className="session-diff-line" data-kind={l.kind}>
              <span className="session-diff-n" aria-hidden="true">{l.n}</span>
              <span className="session-diff-sign" role={l.kind === "same" ? undefined : "img"} aria-label={l.kind === "add" ? t(lang, "diff.added") : l.kind === "del" ? t(lang, "diff.removed") : undefined}>{l.kind === "add" ? "+" : l.kind === "del" ? "−" : ""}</span>
              <span className="session-diff-text">{l.text || " "}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function Changes({ lang, source, id, turns, onCount }: { lang: Lang; source: SessionsSource; id: string; turns: number; onCount(n: number): void }) {
  const [changes, setChanges] = useState<SessionChanges>();
  const [error, setError] = useState<unknown>();
  const [picked, setPicked] = useState<string>();
  const [patch, setPatch] = useState<{ file: string; hunks: PatchHunk[] }>();
  useEffect(() => {
    let gone = false;
    source.changes(id).then(c => { if (!gone) { setChanges(c); setError(undefined); onCount(c.files.length); } }, e => { if (!gone) setError(e); });
    return () => { gone = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, id, turns]);
  const file = changes?.files.find(f => f.path === picked)?.path ?? changes?.files[0]?.path;
  useEffect(() => {
    if (file === undefined) { setPatch(undefined); return; }
    let gone = false;
    source.changes(id, file).then(c => { if (!gone) setPatch({ file, hunks: parsePatch(c.patch ?? "") }); }, e => { if (!gone) setError(e); });
    return () => { gone = true; };
  }, [source, id, turns, file]);
  if (error !== undefined) return <p className="session-panel-note" role="alert">{t(lang, "changes.failed", { error: refusedWords(error, lang) })}</p>;
  if (!changes) return <p className="session-panel-note" aria-busy="true">{t(lang, "changes.loading")}</p>;
  if (changes.files.length === 0) return <p className="session-panel-note" data-part="no-changes">{t(lang, "changes.none")}</p>;
  return (
    <>
      <ul className="session-files" data-part="changes">
        {changes.files.map(f => (
          <li key={f.path}>
            <button type="button" className="session-file" data-file={f.path} aria-pressed={f.path === file} onClick={() => setPicked(f.path)}>
              <Icon name="file" /><span className="session-file-path">{f.path}</span>
              <span className="session-file-counts"><b>+{f.added}</b> <span>−{f.removed}</span></span>
            </button>
          </li>
        ))}
      </ul>
      <div className="session-panel-scroll" role="region" aria-label={file ? t(lang, "changes.patch", { file }) : undefined} tabIndex={0}>
        {patch && patch.file === file && (patch.hunks.length ? <Diff lang={lang} hunks={patch.hunks} /> : <p className="session-panel-note" data-part="no-patch">{t(lang, "changes.noPatch")}</p>)}
      </div>
      <p className="session-panel-foot" data-part="changes-foot">
        <b>{changes.files.length === 1 ? t(lang, "changes.one") : t(lang, "changes.many", { n: changes.files.length })}</b>
        {changes.branch && <span>{t(lang, "changes.read")} · <span className="session-mono">{changes.branch}</span></span>}
      </p>
    </>
  );
}

export function SessionPanel({ lang, source, live, turns, onFold }: {
  lang: Lang; source: SessionsSource; live: SessionLive;
  /** How many turns ended since the session was opened: the changes are read again. */
  turns: number; onFold(): void;
}) {
  const [picked, setPicked] = useState<Tab>();
  const [changed, setChanged] = useState<number>();
  const base = useId();
  const written = writtenPaths(live.items);
  const plan = live.plan ?? [];
  const tabs: { id: Tab; n?: number }[] = [
    ...(live.session.git ? [{ id: "changes" as const, n: changed }] : written.length ? [{ id: "files" as const, n: written.length }] : []),
    ...(plan.length ? [{ id: "plan" as const, n: plan.length }] : []),
  ];
  const tab = tabs.find(x => x.id === picked)?.id ?? tabs[0]?.id;
  if (!tab) return null;
  return (
    <aside className="session-panel" data-part="panel" data-tab={tab} aria-label={t(lang, "panel.label")}>
      <div className="session-panel-head">
        <div className="session-tabs" role="tablist" aria-label={t(lang, "panel.label")}>
          {tabs.map(x => (
            <button key={x.id} type="button" role="tab" id={`${base}-${x.id}`} data-tab={x.id} aria-selected={x.id === tab} aria-controls={`${base}-panel`} onClick={() => setPicked(x.id)}>
              {t(lang, `tab.${x.id}` as const)}{x.n !== undefined && <span> {x.n}</span>}
            </button>
          ))}
        </div>
        <button type="button" className="session-fold" data-part="panel-fold" aria-expanded="true" aria-label={t(lang, "panel.fold")} title={t(lang, "panel.fold")} onClick={onFold}><Icon name="panel" /></button>
      </div>
      <div className="session-panel-body" role="tabpanel" id={`${base}-panel`} aria-labelledby={`${base}-${tab}`}>
        {tab === "changes" && <Changes lang={lang} source={source} id={live.session.id} turns={turns} onCount={setChanged} />}
        {tab === "files" && (
          <div className="session-panel-scroll">
            <p className="session-panel-note">{t(lang, "files.lead")}</p>
            <ul className="session-files" data-part="files">
              {written.map(p => <li key={p}><span className="session-file"><Icon name="file" /><span className="session-file-path">{p}</span></span></li>)}
            </ul>
          </div>
        )}
        {tab === "plan" && (
          <ol className="session-plan session-panel-scroll" data-part="plan">
            {plan.map((p, i) => (
              <li key={i} data-status={p.status}>
                <span className="session-step-mark" data-status={p.status} role="img" aria-label={t(lang, `step.${p.status}` as const)} />
                <span>{p.title}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </aside>
  );
}
