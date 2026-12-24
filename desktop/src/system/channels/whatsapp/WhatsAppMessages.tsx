// The owner's WhatsApp messages, for their main agent (executor `channel.read`): access given with one button, what is kept
// in one sentence, the discussions left aside, and one way out that deletes the copies. The words and the numbers are the
// card's own; a discussion is known by its mark, never by a number.
import { useEffect, useState } from "react";
import { textOf, type AltaClient, type Plan } from "@altasystem/ui-core";
import type { Lang } from "../../../i18n/strings";
import { ConnectCard, READ } from "../ConnectCard";
import { wa } from "./strings";

const NONE: readonly never[] = [], OFF = { channel: "whatsapp", state: "off" };
type Card = Plan["card"];

export function WhatsAppMessages({ client, lang }: { client: AltaClient; lang: Lang }) {
  const [card, setCard] = useState<Card>();
  const [view, setView] = useState<"shown" | "giving" | "aside" | "saving" | "stop">("shown");
  const [aside, setAside] = useState<string[]>([]);
  const refresh = async () => {
    try {
      const c = (await client.plan({ executor: READ, args: { channel: "whatsapp", state: "on" } })).card;
      setCard(c); setAside((c?.kept ?? []).flatMap(k => k.id ?? [])); setView("shown");
    } catch { /* the runtime has no such access: nothing is offered */ }
  };
  useEffect(() => { void refresh(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [client]);

  if (!card || card.blocked) return null;
  const on = card.already === true;
  const all = [...(card.items ?? []), ...(card.kept ?? [])].flatMap(i => (i.id ? [{ id: i.id, name: textOf(i.name, lang) }] : [])).sort((a, b) => a.name.localeCompare(b.name, lang));
  const back = <p><button type="button" className="channels-back" data-act="back" onClick={() => void refresh()}>{wa(lang, "leave")}</button></p>;
  return (
    <section className="channels-panel channels-group" data-part="wa-messages" data-on={on || undefined} data-view={view}>
      <h2 className="channels-group-title">{wa(lang, view === "stop" ? "read.stop" : on ? "read.on" : "read.title")}</h2>
      {view === "giving" ? <><ConnectCard client={client} lang={lang} executor={READ} args={{ channel: "whatsapp", state: "on" }} inputs={NONE} start onReady={r => { if (r) void refresh(); }} />{back}</>
        : view === "saving" ? <><ConnectCard client={client} lang={lang} executor={READ} args={{ channel: "whatsapp", state: "on", except: aside.join(",") || "none" }} inputs={NONE} start onReady={r => { if (r) void refresh(); }} />{back}</>
        : view === "stop" ? <><ConnectCard client={client} lang={lang} executor={READ} args={OFF} inputs={NONE} onReady={r => { if (r) void refresh(); }} />{back}</>
        : view === "aside" ? (
          <>
            <p>{wa(lang, "aside.lead")}</p>
            <ul className="channels-topics wa-aside">
              {all.map(c => (
                <li key={c.id}><label className="wa-check"><input type="checkbox" checked={aside.includes(c.id)} onChange={() => setAside(a => (a.includes(c.id) ? a.filter(x => x !== c.id) : [...a, c.id]))} /><span>{c.name}</span></label></li>
              ))}
            </ul>
            <p className="channels-acts"><button type="button" className="setup-button" data-act="save-aside" onClick={() => setView("saving")}>{wa(lang, "aside.save")}</button><button type="button" className="channels-back" data-act="back" onClick={() => void refresh()}>{wa(lang, "leave")}</button></p>
          </>
        ) : on ? (
          <>
            <p data-part="wa-kept">{textOf(card.lead ?? "", lang)}</p>
            <p className="spaces-hint">{wa(lang, "read.honest")}</p>
            <p className="spaces-label">{wa(lang, "ask")}</p>
            <ul className="channels-topics"><li>{wa(lang, "ask.1")}</li><li>{wa(lang, "ask.2")}</li></ul>
            <p className="channels-acts">
              {all.length > 0 && <button type="button" className="channels-back" data-act="aside" onClick={() => setView("aside")}>{wa(lang, "aside.open").replace("{n}", String(card.kept?.length ?? 0))}</button>}
              <button type="button" className="channels-back" data-act="stop-reading" onClick={() => setView("stop")}>{wa(lang, "read.stop")}</button>
            </p>
          </>
        ) : (
          <>
            <p>{wa(lang, "read.lead")}</p>
            <p className="spaces-hint">{wa(lang, "read.honest")}</p>
            <p className="spaces-hint">{wa(lang, "read.later")}</p>
            <p><button type="button" className="setup-button" data-act="give-access" onClick={() => setView("giving")}>{wa(lang, "read.give")}</button></p>
          </>
        )}
    </section>
  );
}
