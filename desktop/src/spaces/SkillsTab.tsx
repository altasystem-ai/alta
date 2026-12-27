// The tab Skills of a space: what its agents learned while they worked, and the skills its flows made (alta-skill-0.1).
//
// Routes served: `#spaces/<space>/skills` (SpacesRoute { view: "space", tab: "skills" }), and `…/skills/<skill>`: that
// skill in view, its text open (a finished run leads there).
//   skills-source.ts reads the list (GET /api/skills?space=) and the text of a version. Giving one is the executor
//   `skill.give`: its plan card, then the owner's agreement, then the run followed until it ends.
// Words: strings-skills.ts.
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { AltaError, agentLabel, textOf, type AltaClient, type Plan, type RunView, type SkillAgent, type SkillRow } from "@altasystem/ui-core";
import { textIn, type Lang } from "../i18n/strings";
import { MarkdownText, Refused, dayOf, useSend } from "./knowledge-parts";
import type { SpaceProps } from "./props";
import { skillsSourceOf } from "./skills-source";
import { followRun } from "./follow-run";
import { t } from "./strings-skills";
import "./knowledge.css";
import "./skills.css";

const POLL_MS = 700;
/** How often the list is read again: an agent learns at any time. */
const LIST_MS = 30_000;

export function SkillsTab({ lang, source, space, example, client, skill }: SpaceProps & { skill?: string }) {
  const src = skillsSourceOf(source);
  const [got, setGot] = useState<{ skills: SkillRow[]; agents: SkillAgent[] }>();
  const [error, setError] = useState<unknown>();
  const [done, setDone] = useState<string>();
  const read = useCallback(() => src.list(space.id).then(r => { setGot(r); setError(undefined); }, setError), [src, space.id]);
  useEffect(() => {
    setGot(undefined); setDone(undefined);
    void read();
    const timer = setInterval(() => void read(), LIST_MS);
    return () => clearInterval(timer);
  }, [read]);
  if (error !== undefined && !got) return <p className="notice" role="alert">{t(lang, "failed", { error: error instanceof AltaError ? error.code : String(error) })}</p>;
  if (!got) return <p className="lead" aria-busy="true">{t(lang, "loading")}</p>;
  return (
    <section aria-label={textIn(space.title, lang)} data-part="skills">
      <p className="skills-lead">{t(lang, "lead")}</p>
      {example && <p className="notice" role="note">{t(lang, "example")}</p>}
      {done && <p className="notice spaces-done" role="status" data-part="given">{done}</p>}
      {!got.skills.length && <p className="skills-lead" data-part="empty">{t(lang, "empty")}</p>}
      <ul className="skills-list">
        {got.skills.map(k => (
          <One key={k.slug} asked={k.slug === skill} lang={lang} skill={k} agents={got.agents} client={example ? undefined : client}
            text={n => src.text(space.id, k.slug, n)} onGiven={words => { setDone(words); void read(); }} />
        ))}
      </ul>
    </section>
  );
}

function One({ asked, lang, skill, agents, client, text, onGiven }: {
  asked: boolean; lang: Lang; skill: SkillRow; agents: SkillAgent[]; client?: AltaClient; text(n: number): Promise<string>; onGiven(words: string): void;
}) {
  const [open, setOpen] = useState<"read" | "give">();
  const [body, setBody] = useState<string>();
  const { refused, send } = useSend();
  const row = useRef<HTMLLIElement>(null);
  useEffect(() => { if (asked) { setOpen("read"); row.current?.scrollIntoView({ block: "start" }); } }, [asked]);
  const last = skill.revisions.find(r => r.n === skill.current) ?? skill.revisions[0];
  const day = dayOf(last.at, lang);
  // The text of the version in use, read when it is asked for; its front matter is what the card already says.
  useEffect(() => {
    if (open !== "read") return;
    let gone = false;
    setBody(undefined);
    void send(() => text(skill.current)).then(r => { if (!gone && r.ok) setBody(r.value.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "")); });
    return () => { gone = true; };
  }, [open, skill.current]);
  return (
    <li ref={row} className="skills-one" data-skill={skill.slug}>
      <h2>{skill.slug}</h2>
      <p className="skills-about">{skill.description}</p>
      <p className="skills-by">
        {last.agent ? t(lang, "by", { agent: agentLabel(last.agent, agents, lang), day }) : last.flow ? t(lang, "byFlow", { flow: last.flow, day }) : t(lang, "byOther", { day })}
        {" · "}{skill.revisions.length === 1 ? t(lang, "versionOne") : t(lang, "versions", { n: skill.revisions.length })}
      </p>
      <div className="skills-has" data-part="has">
        {skill.given.length === 0 ? t(lang, "none") : (
          <>{t(lang, "has")} <ul>
            {skill.given.map(g => (
              <li key={g.agent.name}>
                {t(lang, "hasVersion", { agent: agentLabel(g.agent, agents, lang), n: g.revision })}
                {g.newer && <span className="skills-newer"> ({t(lang, "newer", { n: skill.current })})</span>}
              </li>
            ))}
          </ul></>
        )}
      </div>
      <div className="skills-acts">
        <button type="button" className="spaces-button" aria-expanded={open === "read"} data-part="read" onClick={() => setOpen(o => (o === "read" ? undefined : "read"))}>{t(lang, open === "read" ? "hide" : "read")}</button>
        <button type="button" className="spaces-button" aria-expanded={open === "give"} data-part="give" disabled={!client} onClick={() => setOpen(o => (o === "give" ? undefined : "give"))}>{t(lang, "give")}</button>
      </div>
      {open === "read" && (
        <div className="skills-text" data-part="text">
          <Refused lang={lang} e={refused} />
          {body !== undefined ? <MarkdownText text={body} /> : refused === undefined && <p aria-busy="true">{t(lang, "loading")}</p>}
        </div>
      )}
      {open === "give" && client && <Give lang={lang} skill={skill} agents={agents} client={client} onClose={() => setOpen(undefined)} onGiven={w => { setOpen(undefined); onGiven(w); }} />}
    </li>
  );
}

/** Giving a version to an agent: which one and to whom, what it changes, then the run. */
function Give({ lang, skill, agents, client, onClose, onGiven }: { lang: Lang; skill: SkillRow; agents: SkillAgent[]; client: AltaClient; onClose(): void; onGiven(words: string): void }) {
  // First an agent that does not have it, else one with an older version.
  const has = new Map(skill.given.map(g => [g.agent.name, g]));
  const first = agents.find(a => !has.has(a.name)) ?? agents.find(a => has.get(a.name)?.newer) ?? agents[0];
  const [agent, setAgent] = useState(first?.name ?? "");
  const [revision, setRevision] = useState(skill.current);
  const [plan, setPlan] = useState<Plan>();
  const [run, setRun] = useState<RunView>();
  const { busy, refused, send } = useSend();
  const said = (x: unknown) => (x === undefined || x === null ? "" : textOf(x as never, lang));
  const name = agents.find(a => a.name === agent);

  useEffect(() => {
    if (!run) return;
    if (run.state === "ok") { onGiven(t(lang, "give.done", { agent: name ? agentLabel(name, agents, lang) : agent, skill: skill.slug, n: revision })); return; }
    if (run.state !== "running") return;
    return followRun(client, run, POLL_MS, setRun);
  }, [run]);

  const prepare = async (e: FormEvent) => {
    e.preventDefault();
    const r = await send(() => client.plan({ executor: "skill.give", args: { skill: skill.slug, agent, revision: String(revision) } }));
    if (r.ok) setPlan(r.value);
  };
  const agree = async () => {
    if (!plan) return;
    const r = await send(() => client.agree(plan.planId, { executor: "skill.give" }));
    if (r.ok) setRun(r.value);
  };
  const card = plan?.card;
  const failed = run && run.state !== "running" && run.state !== "ok" ? run : undefined;
  const result = failed?.result as { message?: unknown; error?: string } | undefined;
  if (!agents.length) return <p className="skills-give" role="note">{t(lang, "give.noAgent")}</p>;
  return (
    <section className="skills-give" aria-label={t(lang, "give.title", { skill: skill.slug })} data-part="give-panel">
      {!plan && (
        <form onSubmit={prepare} className="skills-give-form">
          <div className="skills-fields">
            <label className="spaces-field"><span className="spaces-label">{t(lang, "give.agent")}</span>
              <select value={agent} data-part="give-agent" onChange={e => setAgent(e.target.value)}>
                {agents.map(a => <option key={a.name} value={a.name}>{agentLabel(a, agents, lang)}</option>)}
              </select>
            </label>
            <label className="spaces-field"><span className="spaces-label">{t(lang, "give.version")}</span>
              <select value={revision} data-part="give-version" onChange={e => setRevision(Number(e.target.value))}>
                {skill.revisions.map(r => <option key={r.n} value={r.n}>{t(lang, "give.versionOf", { n: r.n, day: dayOf(r.at, lang) })}</option>)}
              </select>
            </label>
          </div>
          <Refused lang={lang} e={refused} />
          <div className="spaces-form-acts">
            <button type="submit" className="spaces-button spaces-primary" data-part="give-prepare" disabled={busy}>{t(lang, "give.prepare")}</button>
            <button type="button" className="spaces-button" onClick={onClose}>{t(lang, "give.cancel")}</button>
          </div>
        </form>
      )}
      {card && !run && (
        <div className="spaces-plan" data-part="give-plan">
          <p><strong>{said(card.title)}</strong></p>
          <p>{said(card.body)}</p>
          {card.already && <p className="kn-muted" data-part="give-already">{t(lang, "give.already")}</p>}
          {card.blocked && <p className="spaces-refused" role="alert">{said(card.blocked)}</p>}
          <Refused lang={lang} e={refused} />
          <div className="spaces-form-acts">
            {!card.already && <button type="button" className="spaces-button spaces-primary" data-part="give-agree" onClick={agree} disabled={busy || !!card.blocked}>{t(lang, "give.agree")}</button>}
            <button type="button" className="spaces-button" onClick={onClose}>{t(lang, "give.cancel")}</button>
          </div>
        </div>
      )}
      {run?.state === "running" && <p role="status" aria-busy="true">{t(lang, "give.going")}</p>}
      {failed && <p className="spaces-refused" role="alert" data-part="give-failed">{t(lang, "give.failed", { error: said(result?.message) || result?.error || failed.state })}</p>}
    </section>
  );
}
