// An Agent Plugin added from the Charts page (docs/standards/alta-plugin-0.1.md §8): its folder, or the https address of
// its Git repository, is read by the server (POST /api/charts/plugin, capability install), which makes the chart that
// installs it; the page then goes to that chart's own add, where the agent that gets it and its keys are asked. A plugin
// the server refuses is said in its words, and a repository of several plugins offers each.
import { useState, type FormEvent } from "react";
import type { Session } from "../journey/session";
import { tr, type Lang } from "../i18n/strings";
import { chartsHash } from "../chrome/pages";

interface Refused { error?: string; said?: Record<Lang, string>; folders?: string[] }

export function AddPlugin({ session, lang }: { session: Session; lang: Lang }) {
  const [open, setOpen] = useState(false);
  const [source, setSource] = useState("");
  const [reading, setReading] = useState(false);
  const [refused, setRefused] = useState<Refused>();

  const read = async (from: string) => {
    setReading(true); setRefused(undefined);
    try {
      const r = await fetch("/api/charts/plugin", { method: "POST", headers: { "X-Alta-Token": session.token ?? "", "Content-Type": "application/json" }, body: JSON.stringify({ source: from, write: true }) });
      const b = await r.json().catch(() => ({})) as Refused & { id?: string };
      if (r.ok && b.id) { location.hash = chartsHash({ chart: b.id, act: "add" }); return; }
      setRefused(b.error === "turned off" ? { said: { en: tr("en", "charts.plugin.off"), fr: tr("fr", "charts.plugin.off") } } : b);
    } catch { setRefused({}); } finally { setReading(false); }
  };
  const submit = (e: FormEvent) => { e.preventDefault(); if (source.trim() && !reading) void read(source.trim()); };
  const repo = source.trim().split("#")[0];

  if (!open) return (
    <section className="catalog-update" data-part="add-plugin" aria-label={tr(lang, "charts.plugin.title")}>
      <div className="catalog-update-row">
        <p>{tr(lang, "charts.plugin.lead")}</p>
        <button type="button" className="system-link" data-part="plugin-open" onClick={() => setOpen(true)}>{tr(lang, "charts.plugin.open")}</button>
      </div>
    </section>
  );
  return (
    <section className="catalog-update" data-part="add-plugin" aria-label={tr(lang, "charts.plugin.title")}>
      <form className="catalog-update-plan" onSubmit={submit}>
        <h2>{tr(lang, "charts.plugin.title")}</h2>
        <label className="spaces-field">
          <span>{tr(lang, "charts.plugin.source")}</span>
          <input type="text" name="source" autoFocus autoComplete="off" spellCheck={false} placeholder="https://github.com/…" value={source} disabled={reading} onChange={e => { setSource(e.target.value); setRefused(undefined); }} />
        </label>
        <p className="spaces-hint">{tr(lang, "charts.plugin.hint")}</p>
        {refused && <p className="spaces-refused" role="alert" data-part="refused">{refused.folders ? tr(lang, "charts.plugin.several") : refused.said?.[lang] ?? refused.error ?? tr(lang, "charts.plugin.failed")}</p>}
        {refused?.folders && <ul className="plugin-folders">{refused.folders.map(f => <li key={f}><button type="button" className="system-link" onClick={() => { setSource(`${repo}#${f}`); void read(`${repo}#${f}`); }}>{f}</button></li>)}</ul>}
        <p className="catalog-update-actions">
          <button type="submit" className="setup-button" data-part="go" disabled={reading || !source.trim()}>{tr(lang, reading ? "charts.plugin.reading" : "charts.plugin.go")}</button>
          <button type="button" className="system-link" data-part="cancel" onClick={() => { setOpen(false); setRefused(undefined); }}>{tr(lang, "charts.update.cancel")}</button>
        </p>
      </form>
    </section>
  );
}
