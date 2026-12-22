// The Mac app's updates, at the foot of the left bar: the version that runs, and when a newer one is published, a card
// that downloads it, then replaces the app (which opens again on it). Nothing without a server or in the demo.
import { useCallback, useEffect, useState } from "react";
import { tr, type Lang } from "../i18n/strings";
import { errorKey, mb, percent, pollEvery, pressUpdate, problemKey, readUpdate, type Update } from "./update";

export function UpdateCard({ lang, token }: { lang: Lang; token?: string }) {
  const [u, setU] = useState<Update | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let gone = false;
    readUpdate(token).then(next => { if (!gone) setU(next); });
    return () => { gone = true; };
  }, [token, tick]);
  useEffect(() => {
    const t = setTimeout(() => setTick(n => n + 1), pollEvery(u));
    return () => clearTimeout(t);
  }, [u]);
  const press = useCallback(async (what: "check" | "download" | "install") => {
    if (!token) return;
    const next = await pressUpdate(token, what);
    setU(next ?? (await readUpdate(token)));
  }, [token]);
  if (!u) return null;
  const v = u.latest?.version ?? "";
  const notes = u.latest && (
    <a className="update-link" href={u.latest.url} target="_blank" rel="noreferrer">{tr(lang, "update.notes")}</a>
  );
  if (u.state === "idle" || u.state === "checking") {
    return (
      <div className="update-line">
        <span>{tr(lang, "update.version", { version: u.current })}</span>
        {u.state === "checking"
          ? <span className="update-muted">{tr(lang, "update.checking")}</span>
          : <button type="button" className="update-link" onClick={() => void press("check")}>{u.checkedAt ? tr(lang, "update.upToDate") : tr(lang, "update.check")}</button>}
      </div>
    );
  }
  return (
    <section className="update-card" aria-live="polite" aria-label={tr(lang, "update.label")}>
      {u.state === "available" && <>
        <p className="update-title">{tr(lang, "update.available", { version: v })}</p>
        <p className="update-text">{tr(lang, "update.availableText", { current: u.current, size: u.latest ? mb(u.latest.size) : "" })}</p>
        <div className="update-actions">
          <button type="button" className="update-button" onClick={() => void press("download")}>{tr(lang, "update.download")}</button>
          {notes}
        </div>
      </>}
      {u.state === "downloading" && <>
        <p className="update-title">{tr(lang, "update.downloading", { version: v })}</p>
        <progress max={100} value={percent(u)} aria-label={tr(lang, "update.downloading", { version: v })} />
        <p className="update-text">{tr(lang, "update.progress", { percent: percent(u), received: mb(u.progress?.received ?? 0), total: mb(u.progress?.total ?? 0) })}</p>
      </>}
      {u.state === "preparing" && <>
        <p className="update-title">{tr(lang, "update.preparing", { version: v })}</p>
        <progress aria-label={tr(lang, "update.preparing", { version: v })} />
      </>}
      {u.state === "ready" && <>
        <p className="update-title">{tr(lang, "update.ready", { version: v })}</p>
        {u.canInstall ? <>
          <p className="update-text" title={u.error?.message}>{tr(lang, u.error ? errorKey(u.error.code) : "update.readyText")}</p>
          <div className="update-actions">
            <button type="button" className="update-button" onClick={() => void press("install")}>{tr(lang, "update.install")}</button>
            {notes}
          </div>
        </> : <>
          <p className="update-text">{tr(lang, problemKey(u.installProblem))}</p>
          <div className="update-actions">
            <a className="update-button" href={u.latest?.url ?? u.releases} target="_blank" rel="noreferrer">{tr(lang, "update.releases")}</a>
          </div>
        </>}
      </>}
      {u.state === "installing" && <p className="update-title">{tr(lang, "update.installing", { version: v })}</p>}
      {u.state === "error" && <>
        <p className="update-title">{tr(lang, "update.failed")}</p>
        <p className="update-text" title={u.error?.message}>{tr(lang, errorKey(u.error?.code))}</p>
        <div className="update-actions">
          <button type="button" className="update-button" onClick={() => void press(u.latest ? "download" : "check")}>{tr(lang, "update.retry")}</button>
          <a className="update-link" href={u.latest?.url ?? u.releases} target="_blank" rel="noreferrer">{tr(lang, "update.releases")}</a>
        </div>
      </>}
    </section>
  );
}
