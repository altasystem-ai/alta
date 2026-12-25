// The update of the catalog from the store, above the catalog of the Charts page: what the server carries the `alta`
// command for (server/lib/catalog-update.mjs, docs/standards/alta-index-0.1.md §9a). It reads GET /api/market/update
// (when each repository was read, how many charts are not here yet), shows its plan card on a press (what it downloads,
// where it writes, that it installs nothing), runs it only on the second press (POST, capability install), follows its
// progress, then has the catalog read again. Nothing here decides what to pull: the server says.
import { useEffect, useState } from "react";
import type { Session } from "../journey/session";
import { tr, type Lang } from "../i18n/strings";

interface Repo { name: string; url: string; updated?: string; charts: number }
export interface UpdateState {
  state: "idle" | "running" | "done" | "failed";
  phase?: "index" | "charts"; done?: number; total?: number; pulled?: number; failed?: { id: string; error: string }[]; error?: string;
  repos: Repo[]; missing: number; writes: string[];
}

const call = async (token: string | undefined, method: "GET" | "POST"): Promise<UpdateState> => {
  const r = await fetch("/api/market/update", { method, headers: { "X-Alta-Token": token ?? "", ...(method === "POST" ? { "Content-Type": "application/json" } : {}) }, ...(method === "POST" ? { body: "{}" } : {}) });
  const b = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(typeof b?.error === "string" ? (b.error === "turned off" ? "off" : b.error) : `HTTP ${r.status}`);
  return b as UpdateState;
};

const when = (iso: string, lang: Lang) => new Date(iso).toLocaleString(lang === "fr" ? "fr-FR" : "en-US", { dateStyle: "medium", timeStyle: "short" });
const hostOf = (url: string) => { try { return new URL(url).host; } catch { return url; } };

export function CatalogUpdate({ session, lang, onDone }: { session: Session; lang: Lang; onDone(): void }) {
  const [s, setS] = useState<UpdateState>();
  const [planning, setPlanning] = useState(false);
  const [refused, setRefused] = useState<string>();

  useEffect(() => {
    if (session.demo) return;
    let gone = false;
    call(session.token, "GET").then(x => { if (!gone) setS(x); }, () => {});
    return () => { gone = true; };
  }, [session]);

  // While it runs, its progress once a second; at its end, the catalog is read again (`idle`: the server read it by
  // itself, and says nothing more of it).
  useEffect(() => {
    if (s?.state !== "running") return;
    const t = setInterval(() => {
      call(session.token, "GET").then(x => { setS(x); if (x.state === "done" || x.state === "idle") onDone(); }, () => {});
    }, 1000);
    return () => clearInterval(t);
  }, [s?.state, session, onDone]);

  if (!s || !s.repos.length) return null;
  const repo = s.repos[0];
  const go = () => {
    setRefused(undefined);
    call(session.token, "POST").then(x => { setPlanning(false); setS(x); }, e => {
      // The server reads it by itself just now: its progress is shown, in place of a refusal.
      call(session.token, "GET").then(x => { if (x.state === "running") { setPlanning(false); setS(x); } else setRefused((e as Error).message); }, () => setRefused((e as Error).message));
    });
  };

  return (
    <section className="catalog-update" data-part="catalog-update" data-state={s.state} aria-label={tr(lang, "charts.update.title")}>
      {!planning && (
        <div className="catalog-update-row">
          <p data-part="read">
            {s.state === "running"
              ? (s.phase === "charts" ? tr(lang, "charts.update.pulling", { done: s.done ?? 0, total: s.total ?? 0 }) : tr(lang, "charts.update.reading"))
              : repo.updated
                ? tr(lang, "charts.update.read", { host: hostOf(repo.url), when: when(repo.updated, lang), n: repo.charts })
                : tr(lang, "charts.update.never", { host: hostOf(repo.url) })}
          </p>
          {s.state !== "running" && <button type="button" className="system-link" data-part="update" onClick={() => setPlanning(true)}>{tr(lang, "charts.update.open")}</button>}
        </div>
      )}
      {s.state === "done" && !planning && (
        <p className="catalog-update-note" role="status" data-part="done">
          {tr(lang, "charts.update.done", { n: s.pulled ?? 0 })}
          {s.failed?.length ? ` ${tr(lang, "charts.update.someFailed", { ids: s.failed.map(f => f.id).join(", ") })}` : ""}
        </p>
      )}
      {s.state === "failed" && !planning && <p className="spaces-refused" role="alert" data-part="failed">{tr(lang, "charts.update.failed", { error: s.error ?? "" })}</p>}
      {planning && (
        <div className="catalog-update-plan" data-part="plan">
          <h2>{tr(lang, "charts.update.title")}</h2>
          <p>{tr(lang, "charts.update.body", { host: hostOf(repo.url) })}</p>
          <dl className="catalog-update-kv">
            <div><dt>{tr(lang, "charts.update.from")}</dt><dd><code>{repo.url}</code></dd></div>
            <div><dt>{tr(lang, "charts.update.missing")}</dt><dd data-part="missing">{repo.updated ? String(s.missing) : tr(lang, "charts.update.missingUnknown")}</dd></div>
            <div><dt>{tr(lang, "charts.update.writes")}</dt><dd>{s.writes.map(w => <code key={w}>~/{w}</code>).reduce<React.ReactNode[]>((a, x, i) => (i ? [...a, ", ", x] : [x]), [])}</dd></div>
          </dl>
          <p className="instance-small">{tr(lang, "charts.update.nothingInstalled")}</p>
          {refused && <p className="spaces-refused" role="alert" data-part="refused">{refused === "off" ? tr(lang, "charts.update.off") : tr(lang, "charts.update.failed", { error: refused })}</p>}
          <p className="catalog-update-actions">
            <button type="button" className="setup-button" data-part="go" onClick={go}>{tr(lang, "charts.update.go")}</button>
            <button type="button" className="system-link" data-part="cancel" onClick={() => { setPlanning(false); setRefused(undefined); }}>{tr(lang, "charts.update.cancel")}</button>
          </p>
        </div>
      )}
    </section>
  );
}
