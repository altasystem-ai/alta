// What the agent asks before it goes on, with the answers it takes: on the page of a session and in a tile.
import type { SessionAsk } from "@altasystem/ui-core";
import type { Lang } from "../i18n/strings";
import { askButtons } from "./live";
import { t } from "./strings";

export function AskCard({ lang, ask, name, busy, onAnswer }: { lang: Lang; ask: SessionAsk; /** The agent's name. */ name: string; busy: boolean; onAnswer(option: string): void }) {
  return (
    <section className="session-ask" data-part="ask" data-ask={ask.id} aria-label={t(lang, "ask.label", { name })}>
      {/* What a yes is given to, character for character: never read as markdown, which takes some out. */}
      <p className="session-ask-title"><code>{ask.title}</code></p>
      <div className="session-ask-options">
        {askButtons(ask, lang).map(o => (
          <button key={o.id} type="button" className="session-button" data-kind={o.kind} data-option={o.id} title={o.label} disabled={busy} onClick={() => onAnswer(o.id)}>{o.words}</button>
        ))}
      </div>
    </section>
  );
}
