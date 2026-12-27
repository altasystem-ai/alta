// What Telegram offers once its bot answers (./own-steps OWN_AFTER): the owner's group, one topic per agent, shown right
// after the pairing and on the page of a bot connected before. The card of the executor `channel.topics` says what is
// left to do in Telegram (its `todo`, one thing at a time, each ticked by itself) and, once all of it is there, the topics
// are made with no other press. Nothing waits on the server meanwhile, and the bot goes on answering.
//
// Staying in direct messages is a choice of the same rank: kept on this browser, and the group stays one press away.
import { useEffect, useState } from "react";
import { textOf, type Plan } from "@altasystem/ui-core";
import { ConnectCard, TOPICS } from "./ConnectCard";
import type { OwnAfterProps } from "./own-steps";
import { tg } from "./telegram-words";

const DIRECT = "alta.channels.telegram.direct";
const kept = () => { try { return localStorage.getItem(DIRECT) === "1"; } catch { return false; } };
const keep = (on: boolean) => { try { if (on) localStorage.setItem(DIRECT, "1"); else localStorage.removeItem(DIRECT); } catch { /* not kept: asked again next time */ } };

type PlanCard = Plan["card"];
type View = "reading" | "offer" | "steps" | "ready";

export function TelegramGroup({ channel, client, lang, onChange }: OwnAfterProps) {
  const [view, setView] = useState<View>("reading");
  const [direct, setDirect] = useState(kept);
  const [agents, setAgents] = useState<string[]>([]);

  // Where the machine is: the group in place, its steps begun (the bot is in a group), or nothing yet.
  const read = async (): Promise<{ card?: PlanCard }> => { try { return await client.plan({ executor: TOPICS, args: { channel } }); } catch { return {}; } };
  const named = (card?: PlanCard) => (card?.items ?? []).map(i => textOf(i.name, lang));
  useEffect(() => {
    let gone = false;
    void read().then(({ card }) => {
      if (gone) return;
      setAgents(named(card));
      setView(card?.already ? "ready" : card && !card.blocked || card?.todo?.some(t => t.done) ? "steps" : "offer");
    });
    return () => { gone = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client, channel, lang]);

  const start = () => { keep(false); setDirect(false); setView("steps"); };
  const ready = () => { void read().then(({ card }) => { setAgents(named(card)); setView("ready"); onChange(); }); };
  if (view === "reading") return null;
  return (
    <section className="channels-panel channels-group" data-part="group" data-view={view}>
      <h2 className="channels-group-title">{tg(lang, "group.title")}</h2>
      {view === "ready" ? (
        <>
          <p className="notice" role="status">{tg(lang, "group.ready")}</p>
          <ul className="channels-topics" data-part="topics">{agents.map(a => <li key={a}>{a}</li>)}</ul>
        </>
      ) : view === "offer" && (
        <>
          <p>{direct ? tg(lang, "group.direct.is") : tg(lang, "group.lead")}</p>
          <p className="spaces-hint">{tg(lang, "group.only")}</p>
        </>
      )}
      {view === "offer" && (
        <p className="channels-acts">
          <button type="button" className="setup-button" data-act="make-group" onClick={start}>{tg(lang, "group.make")}</button>
          {!direct && <button type="button" className="channels-back" data-act="stay-direct" onClick={() => { keep(true); setDirect(true); }}>{tg(lang, "group.direct")}</button>}
        </p>
      )}
      {view === "steps" && (
        <>
          <ConnectCard client={client} lang={lang} executor={TOPICS} args={{ channel }} inputs={NONE} start onReady={r => { if (r) ready(); }} />
          <p><button type="button" className="channels-back" data-act="stay-direct" onClick={() => { keep(true); setDirect(true); setView("offer"); }}>{tg(lang, "group.direct")}</button></p>
        </>
      )}
    </section>
  );
}
/** The card has no field: one list for good, so the card is not mounted again at each render. */
const NONE: readonly [] = [];
