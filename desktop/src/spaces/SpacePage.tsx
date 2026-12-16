// One space (`#spaces/<space>[/<tab>[/<item>]]`): its header (the title its owner gave it, its state, its lead) and its
// five tabs. Team is here (each instance with its role, its agents, its state, a link to its page, and "Add"); the
// others are their own files, each with the props of props.ts: KnowledgeTab.tsx (and KnowledgeDocument.tsx for a
// document open), DecisionsTab.tsx, ThreadsTab.tsx. The decisions that wait are the queue's count, never the page's.
import { statusWord, type InstanceRow } from "@altasystem/ui-core";
import { SPACE_TABS, spacesHash, type SpaceTab, type SpacesRoute } from "../chrome/pages";
import { resumeHash } from "../system/resume";
import { textIn, type Lang } from "../i18n/strings";
import { t } from "./strings";
import { Back, Frame } from "./frame";
import { KnowledgeTab } from "./KnowledgeTab";
import { KnowledgeDocument } from "./KnowledgeDocument";
import { DecisionsTab } from "./DecisionsTab";
import { ThreadsTab } from "./ThreadsTab";
import { ProjectsTab } from "./ProjectsTab";
import { ActivityTab } from "./ActivityTab";
import type { SpaceProps } from "./props";

export function SpacePage(p: SpaceProps & { route: Extract<SpacesRoute, { view: "space" }> }) {
  const { lang, space, route } = p;
  const lead = space.instances.find(i => i.lead);
  return (
    <Frame id="space">
      <Back lang={lang} />
      <header className="space-head" data-space={space.id}>
        <h1>{space.title}</h1>
        <p className="space-head-line">
          <span><span className="spaces-dot" data-health={space.health} aria-hidden="true" />{statusWord("health", space.health, lang)}</span>
          {space.mainLead ? <span data-part="lead">{t(lang, "row.lead")} · {textIn(space.mainLead.title, lang)} <span className="spaces-muted">· {t(lang, "row.mainLead")}</span></span>
            : lead && <span>{t(lang, "row.lead")} · {agents(lead, lang)}</span>}
          <span className="spaces-muted">{t(lang, "row.id", { id: space.id })}</span>
        </p>
      </header>
      <nav className="flows-tabs space-tabs" aria-label={t(lang, "space.tabs")}>
        {SPACE_TABS.map(tab => (
          <a key={tab} className="flows-tab" role="tab" aria-selected={route.tab === tab} href={spacesHash({ view: "space", space: space.id, tab })} data-tab={tab}>
            {t(lang, `tab.${tab}` as const)}
            {tab === "decisions" && space.waiting ? <span className="flows-tab-n"> {space.waiting}</span> : null}
            {tab === "projects" && space.projects.length ? <span className="flows-tab-n"> {space.projects.length}</span> : null}
          </a>
        ))}
      </nav>
      <div className="space-body" role="tabpanel" data-tab={route.tab}>
        <Tab {...p} tab={route.tab} />
      </div>
    </Frame>
  );
}

function Tab(p: SpaceProps & { tab: SpaceTab; route: Extract<SpacesRoute, { view: "space" }> }) {
  const { route, ...props } = p;
  if (p.tab === "knowledge") return route.doc !== undefined ? <KnowledgeDocument {...props} doc={route.doc} /> : <KnowledgeTab {...props} />;
  if (p.tab === "decisions") return <DecisionsTab {...props} decision={route.decision} />;
  if (p.tab === "threads") return <ThreadsTab {...props} thread={route.thread} />;
  if (p.tab === "projects") return <ProjectsTab {...props} />;
  if (p.tab === "activity") return <ActivityTab {...props} day={route.day} />;
  return <TeamTab {...props} />;
}

/**
 * What is left to do for an instance, in the document's words (its `todo`: the step's title, and the titles of the
 * objects it is about, such as a skill that is missing). Nothing when the document has none: a page never works it out.
 */
/** What is left to do for an instance. `resume`: each todo links to what is left to do (resume.ts; never inside a card, itself a link). */
export function InstanceTodos({ lang, todos, resume }: { lang: Lang; todos: InstanceRow["todos"]; resume?: boolean }) {
  if (!todos.length) return null;
  return (
    <span className="space-member-todo" data-part="todo">
      {todos.map(x => (
        <span key={`${x.chart}/${x.step}`} data-step={x.step}>
          {x.about.length > 0 && <span data-part="about">{t(lang, "team.about", { what: x.about.map(a => textIn(a, lang)).join(", ") })}</span>}
          <span data-part="todo-title">{t(lang, "team.todo", { title: textIn(x.title, lang) })}</span>
          {resume && <a className="link link-strong" data-part="todo-resume" href={resumeHash(x)}>{t(lang, "team.resume")} →</a>}
        </span>
      ))}
    </span>
  );
}

const agents = (i: InstanceRow, lang: Lang) => i.agents.map(a => textIn(a.title, lang)).join(", ") || i.chart;

/** The tab Team: the instances of the space, the lead first, and a way to add one. */
export function TeamTab({ lang, space }: SpaceProps) {
  const roleOf = (i: InstanceRow) => (i.lead ? t(lang, "team.lead") : i.roles.length ? t(lang, "team.role", { role: i.roles.join(", ") }) : t(lang, "team.member"));
  const add = spacesHash({ view: "add", space: space.id });
  return (
    <section className="space-team" aria-label={t(lang, "tab.team")}>
      {space.instances.length === 0 && !space.mainLead && <p className="lead">{t(lang, "team.empty")}</p>}
      <ul className="space-team-grid">
        {space.mainLead && <MainLeadCard lang={lang} space={space} />}
        {space.instances.filter(i => !i.through.length).map(i => (
          <li key={i.chart} data-chart={i.chart}>
            <a className="space-member-card" href={spacesHash({ view: "instance", space: space.id, chart: i.chart })}>
              <span className="space-member-role" data-lead={i.lead || undefined}>{roleOf(i)}</span>
              <span className="space-member-name">{agents(i, lang)}</span>
              <span className="space-member-chart">{i.chart} · {t(lang, "team.version", { version: i.version })}</span>
              <span className="space-member-state"><span className="spaces-dot" data-health={i.health} aria-hidden="true" />{statusWord("health", i.health, lang)}</span>
              <InstanceTodos lang={lang} todos={i.todos} />
              <span className="space-member-open">{t(lang, "team.open")} →</span>
            </a>
          </li>
        ))}
        <li>
          <a className="space-member-card space-member-add" href={add} data-part="add">
            <span className="space-member-name">{space.instances.some(i => i.lead) || space.mainLead ? t(lang, "team.add") : t(lang, "team.addLead")}</span>
            <span className="space-member-chart">{t(lang, "team.addNote")}</span>
          </a>
        </li>
      </ul>
    </section>
  );
}

/**
 * The machine's main agent as the lead of the space (the document's `roles.lead` with the agent `main`): its name as the
 * document names it, and its directing, on (`through`: the instance that gives it the work of a lead, removed from its
 * own page to turn it off) or off (turned on by adding that chart, from the catalog of the space). Read, never computed.
 */
function MainLeadCard({ lang, space }: Pick<SpaceProps, "lang" | "space">) {
  const m = space.mainLead!;
  const through = m.through ? space.instances.find(i => i.chart === m.through) : undefined;
  return (
    <li data-chart={m.chart} data-part="main-lead" data-directing={m.through ? "on" : "off"}>
      <div className="space-member-card">
        <span className="space-member-role" data-lead>{t(lang, "team.lead")}</span>
        <span className="space-member-name">{textIn(m.title, lang)}</span>
        <span className="space-member-chart">{t(lang, "team.main")}</span>
        {through && <span className="space-member-state"><span className="spaces-dot" data-health={through.health} aria-hidden="true" />{statusWord("health", through.health, lang)}</span>}
        <span className="space-member-chart" data-part="directing">{m.through ? t(lang, "team.directingOn", { chart: m.through }) : t(lang, "team.directingOff")}</span>
        {through && <InstanceTodos lang={lang} todos={through.todos} />}
        {m.through
          ? <a className="link" data-part="directing-off" href={spacesHash({ view: "instance", space: space.id, chart: m.through })}>{t(lang, "team.turnOff")} →</a>
          : <a className="link link-strong" data-part="directing-on" href={spacesHash({ view: "add", space: space.id })}>{t(lang, "team.turnOn")} →</a>}
      </div>
    </li>
  );
}
