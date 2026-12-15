// "Ask the team" on a project's page (RFC 0029 §6): a request to the development team installed in the project's folder,
// through the run engine as every action is: POST /api/runs/plan { executor: "project.run", args: { space, project,
// request } } gives the plan card the server writes (its title, its body, its risk; `blocked` or `unsupported` when
// it cannot run), the owner's click on it is the agreement (POST /api/runs/run), then the run is followed
// (GET /api/runs/<id>) until the team's answer: its text, whether it ends on a question, the git state after. The page
// computes nothing of it. The server must be started with --allow-projects; otherwise its refusal is shown.
// Words: strings-projects.ts.
import { useEffect, useState, type FormEvent } from "react";
import { textOf, type AltaClient, type Plan, type RunView } from "@altasystem/ui-core";
import type { Lang } from "../i18n/strings";
import { Panel, Refused, useSend } from "./SpacesPage";
import { t } from "./strings-projects";

const REQUEST_MAX = 4000;
const POLL_MS = 2000;
type Result = { ok?: boolean; text?: string; question?: boolean; message?: unknown; error?: string; git?: { branch?: string | null; changed?: number | null; commit?: string | null } };

export function AskTeam({ lang, client, space, project, title, onClose }: { lang: Lang; client: AltaClient; space: string; project: string; title: string; onClose(): void }) {
  const [request, setRequest] = useState("");
  const [plan, setPlan] = useState<Plan>();
  const [run, setRun] = useState<RunView>();
  const { busy, refused, send } = useSend();
  const said = (x: unknown) => (x === undefined || x === null ? "" : textOf(x as never, lang));

  // The run followed until it ends; nothing is computed here, the server's view is shown.
  useEffect(() => {
    if (!run || run.state !== "running") return;
    let gone = false;
    const timer = setTimeout(() => { client.run(run.id).then(v => { if (!gone) setRun(v); }, () => {}); }, POLL_MS);
    return () => { gone = true; clearTimeout(timer); };
  }, [client, run]);

  const prepare = async (e: FormEvent) => {
    e.preventDefault();
    const p = await send(() => client.plan({ executor: "project.run", args: { space, project, request: request.trim() } }));
    if (p) setPlan(p);
  };
  const agree = async () => {
    if (!plan) return;
    const v = await send(() => client.agree(plan.planId, { executor: "project.run" }));
    if (v) setRun(v);
  };
  const again = () => { setPlan(undefined); setRun(undefined); setRequest(""); };
  const card = plan?.card;
  const result = run?.result as Result | undefined;

  return (
    <Panel title={t(lang, "run.title", { title })} label={t(lang, "run.title", { title })} lead={<p className="spaces-panel-lead">{t(lang, "run.lead")}</p>}>
      {!plan && (
        <form className="spaces-form" onSubmit={prepare} data-part="ask-form">
          <label className="spaces-field">
            <span className="spaces-label">{t(lang, "run.request")}</span>
            <textarea name="request" rows={5} value={request} maxLength={REQUEST_MAX} autoComplete="off" onChange={e => setRequest(e.target.value)} required />
          </label>
          <Refused lang={lang} e={refused} />
          <div className="spaces-form-acts">
            <button type="submit" className="spaces-button spaces-primary" disabled={busy || !request.trim()}>{busy ? t(lang, "run.reading") : t(lang, "run.plan")}</button>
            <button type="button" className="spaces-button" onClick={onClose}>{t(lang, "act.cancel")}</button>
          </div>
        </form>
      )}
      {plan && !run && card && (
        <div className="spaces-plan" data-part="ask-plan">
          <p><strong>{said(card.title)}</strong></p>
          <p>{said(card.body)}</p>
          {card.notice && <p className="notice" role="note" data-part="ask-risk">{said(card.notice)}</p>}
          {card.blocked && <p className="spaces-refused" role="alert" data-part="ask-blocked">{said(card.blocked)}</p>}
          {card.unsupported && <p className="spaces-refused" role="alert" data-part="ask-unsupported">{said(card.unsupported)}</p>}
          <Refused lang={lang} e={refused} />
          <div className="spaces-form-acts">
            <button type="button" className="spaces-button spaces-primary" data-part="ask-agree" onClick={agree} disabled={busy || !!card.blocked || !!card.unsupported}>{busy ? t(lang, "act.sending") : said(card.cta) || t(lang, "run.agree")}</button>
            <button type="button" className="spaces-button" onClick={() => setPlan(undefined)}>{t(lang, "act.cancel")}</button>
          </div>
        </div>
      )}
      {run && run.state === "running" && (
        <div data-part="ask-going">
          <p role="status" aria-busy="true">{t(lang, "run.going")}</p>
          <div className="spaces-form-acts">
            <button type="button" className="spaces-button" onClick={() => { void send(() => client.cancel(run.id)); }}>{t(lang, "run.stop")}</button>
          </div>
        </div>
      )}
      {run && run.state !== "running" && (
        <div data-part="ask-result" data-state={run.state}>
          {run.state === "ok" ? <p role="status"><strong>{said(result?.message)}</strong></p>
            : <p className="spaces-refused" role="alert">{t(lang, "run.failed", { error: said(result?.message) || result?.error || run.state })}</p>}
          {result?.text && <pre className="space-project-answer" data-part="ask-text">{result.text}</pre>}
          {result?.question && <p className="notice" role="note">{t(lang, "run.question")}</p>}
          {result?.git && (
            <p className="instance-small" data-part="ask-git">
              {t(lang, "run.git", { branch: String(result.git.branch ?? "?"), changed: String(result.git.changed ?? "?") })}
              {result.git.commit ? ` · ${t(lang, "run.commit", { commit: result.git.commit })}` : ""}
            </p>
          )}
          <div className="spaces-form-acts">
            <button type="button" className="spaces-button" onClick={again}>{t(lang, "run.again")}</button>
            <button type="button" className="spaces-button" onClick={onClose}>{t(lang, "act.close")}</button>
          </div>
        </div>
      )}
    </Panel>
  );
}
