// The Flows page when the machine has no flow: what a flow is (steps, each done by an agent, a script or a person) and
// how to add one, in the Apps page's look: a flow goes with a chart (its folder, `alta lint`, `alta install`), with the
// guide and the format on docs.altasystem.ai. The page's words address nobody.
import { HowTo } from "../chrome/HowTo";
import { tr, type Key, type Lang } from "../i18n/strings";

const DOCS = "https://docs.altasystem.ai";
export const guideUrl = (lang: Lang) => `${DOCS}${lang === "fr" ? "/fr" : ""}/charts/guides/ship-flows`;
export const SPEC_URL = `${DOCS}/reference/advanced/specs/alta-flow-0.1`;

/** Who does a step, as the graph draws them (1.5 px strokes, square ends). */
const WHO: { id: string; title: Key; text: Key; glyph: string }[] = [
  // A face on a screen: an agent.
  { id: "agent", title: "flows.empty.agent", text: "flows.empty.agentText", glyph: "M4 4h12v9H4z M7.5 8h1 M11.5 8h1 M7 17h6 M10 13v4" },
  // A prompt and a line: a script.
  { id: "script", title: "flows.empty.script", text: "flows.empty.scriptText", glyph: "M3 4h14v12H3z M6 8l2.5 2L6 12 M10 12h4" },
  // A person: a head and shoulders.
  { id: "person", title: "flows.empty.person", text: "flows.empty.personText", glyph: "M10 3.5a3 3 0 1 0 0 6a3 3 0 1 0 0-6z M4 17c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" },
];

function Glyph({ d }: { d: string }) {
  return (
    <svg className="glyph" viewBox="0 0 20 20" width="22" height="22" aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" />
    </svg>
  );
}

/** Three steps joined, still to come: dashed boxes on the grid. */
function Drawing() {
  return (
    <svg className="flows-empty-drawing" viewBox="0 0 300 96" width="300" height="96" aria-hidden="true">
      <g fill="var(--aui-color-canvas)" stroke="currentColor" strokeWidth="1.2" strokeDasharray="4 3">
        <rect x="6" y="30" width="72" height="36" />
        <rect x="114" y="6" width="72" height="36" />
        <rect x="114" y="54" width="72" height="36" />
        <rect x="222" y="30" width="72" height="36" />
      </g>
      <g fill="none" stroke="currentColor" strokeWidth="1.2">
        <path d="M78 48h18v-24h18 M96 48v24h18 M186 24h18v24h18 M186 72h18v-24" />
      </g>
    </svg>
  );
}

export function FlowsEmpty({ lang }: { lang: Lang }) {
  return (
    <div className="flows-empty">
      <section className="flows-empty-hero" aria-labelledby="flows-empty-title">
        <div className="flows-empty-art"><Drawing /></div>
        <div className="flows-empty-body">
          <h2 id="flows-empty-title" className="flows-empty-title">{tr(lang, "flows.empty.title")}</h2>
          <p className="flows-empty-lead">{tr(lang, "flows.empty.lead")}</p>
          <ul className="flows-empty-who">
            {WHO.map(w => (
              <li key={w.id} data-who={w.id}>
                <Glyph d={w.glyph} />
                <div><p className="flows-empty-who-title">{tr(lang, w.title)}</p><p className="flows-empty-who-text">{tr(lang, w.text)}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <HowTo id="flows-add" title={tr(lang, "flows.add.title")} lead={tr(lang, "flows.add.lead")} steps={[
        { text: tr(lang, "flows.add.folder"), tree: tr(lang, "flows.add.folderTree") },
        { text: tr(lang, "flows.add.lint"), command: tr(lang, "flows.add.lintCommand") },
        { text: tr(lang, "flows.add.install"), command: tr(lang, "flows.add.installCommand") },
      ]} links={[
        { href: guideUrl(lang), words: tr(lang, "flows.add.guide"), strong: true },
        { href: SPEC_URL, words: tr(lang, "flows.add.spec") },
      ]} />
    </div>
  );
}
