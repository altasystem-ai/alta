// What the owner wants from an installed chart that is personalised (alta-chart §9a): the text its agent wrote after the
// conversation that opened at the end of the install, to read, to change by hand, and a way back to that conversation.
// On the page of a chart (ChartsPage.tsx) and of an instance of a space (spaces/InstancePage.tsx). It shows nothing for a
// chart that is not personalised (GET /api/charts/preferences answers 404).
import { useEffect, useState } from "react";
import type { AltaClient } from "@altasystem/ui-core";
import { sessionsHash } from "../chrome/pages";
import { tr, type Lang } from "../i18n/strings";
import "../spaces/threads.css";
import "../spaces/projects.css";

const MAX = 8000;
/** The server's reason of a refusal, or its words. */
const why = (e: unknown) => { const x = e as { reason?: string; code?: string; message?: string }; return x?.message || x?.reason || x?.code || "error"; };

/** Opens the chart's conversation with its agent (started when there is none). */
export async function talkAbout(client: AltaClient, chart: string): Promise<string | undefined> {
  const r = await client.chartPersonalize?.(chart);
  return r && sessionsHash({ view: "session", id: r.session.id, space: r.session.space });
}

export function Preferences({ client, chart, lang, agent }: { client: AltaClient; chart: string; lang: Lang; agent?: string }) {
  const [text, setText] = useState<string>();
  const [draft, setDraft] = useState<string>();
  const [busy, setBusy] = useState<"save" | "talk">();
  const [problem, setProblem] = useState<string>();
  useEffect(() => {
    let gone = false;
    const read = () => { client.chartPreferences?.(chart).then(r => { if (!gone) setText(r.text.trim()); }, () => { /* not personalised, or not read: nothing to show */ }); };
    read();
    // The agent may have written it since: read again when the window comes back.
    addEventListener("focus", read);
    return () => { gone = true; removeEventListener("focus", read); };
  }, [client, chart]);
  if (text === undefined) return null;
  const save = async () => {
    setBusy("save"); setProblem(undefined);
    try { const r = await client.chartPreferencesSave!({ id: chart, text: draft ?? "" }); setText(r.text.trim()); setDraft(undefined); } catch (e) { setProblem(tr(lang, "prefs.failed", { error: why(e) })); }
    setBusy(undefined);
  };
  const talk = async () => {
    setBusy("talk"); setProblem(undefined);
    try { const to = await talkAbout(client, chart); if (to) location.hash = to; } catch (e) {
      setProblem((e as { reason?: string }).reason === "NoSessions" ? tr(lang, "prefs.noTalk") : tr(lang, "prefs.failed", { error: why(e) }));
      setBusy(undefined);
    }
  };
  return (
    <section className="instance-section chart-preferences" data-part="preferences" aria-label={tr(lang, "prefs.title")}>
      <div className="project-section-head">
        <h2 className="threads-section">{tr(lang, "prefs.title")}</h2>
        {draft === undefined && <button type="button" className="spaces-link" data-part="edit" onClick={() => setDraft(text)}>{tr(lang, "prefs.edit")}</button>}
      </div>
      <p className="instance-small">{agent ? tr(lang, "prefs.lead", { agent }) : tr(lang, "prefs.leadPlain")}</p>
      {draft !== undefined ? (
        <form className="project-instructions-form" onSubmit={e => { e.preventDefault(); void save(); }}>
          <textarea className="project-instructions-field" name="preferences" rows={8} autoFocus value={draft} maxLength={MAX} aria-label={tr(lang, "prefs.field")} onChange={e => setDraft(e.target.value)} />
          <div className="spaces-form-acts">
            <button type="submit" className="spaces-button spaces-primary" disabled={!!busy}>{tr(lang, busy === "save" ? "prefs.saving" : "prefs.save")}</button>
            <button type="button" className="spaces-button" onClick={() => setDraft(undefined)}>{tr(lang, "prefs.cancel")}</button>
          </div>
        </form>
      ) : (
        <>
          {text ? <p className="project-instructions" data-part="preferences-text">{text}</p> : <p className="spaces-muted" data-part="preferences-none">{tr(lang, "prefs.none")}</p>}
          <div className="spaces-form-acts"><button type="button" className="spaces-button" data-part="talk" disabled={!!busy} onClick={() => void talk()}>{tr(lang, busy === "talk" ? "prefs.opening" : "prefs.talk")}</button></div>
        </>
      )}
      {problem && <p className="spaces-refused" role="alert">{problem}</p>}
    </section>
  );
}
