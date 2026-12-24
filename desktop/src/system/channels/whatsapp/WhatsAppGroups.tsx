// One WhatsApp group per agent, once the phone is linked: the agents to choose, one button, then the groups made by Alta in
// a community of the owner (executor `channel.topics`). The card's items say which agents there are and which have theirs.
import { useEffect, useState } from "react";
import { textOf, type AltaClient, type Plan } from "@altasystem/ui-core";
import type { Lang } from "../../../i18n/strings";
import { ConnectCard, TOPICS } from "../ConnectCard";
import { wa } from "./strings";

const NONE: readonly never[] = [];
const MAIN = "main";
interface Place { id: string; name: string; made: boolean }

export function WhatsAppGroups({ client, lang }: { client: AltaClient; lang: Lang }) {
  const [places, setPlaces] = useState<Place[]>();
  const [chosen, setChosen] = useState<string[]>([]);
  // `list`: the agents to choose; `making`: the run; `ready`: the groups that are there.
  const [view, setView] = useState<"list" | "making" | "ready">("list");
  const plan = async (agents?: string): Promise<Plan["card"] | undefined> => { try { return (await client.plan({ executor: TOPICS, args: { channel: "whatsapp", ...(agents ? { agents } : {}) } })).card; } catch { return undefined; } };
  const read = async () => {
    const card = await plan();
    if (!card || card.blocked) return undefined;
    const all = (card.items ?? []).flatMap(i => (i.id ? [{ id: i.id, name: textOf(i.name, lang), made: i.done === true }] : []));
    const made = all.filter(p => p.made && p.id !== MAIN).map(p => p.id).join(",");
    // Made and closed since (undone, or linked again): they are offered again.
    return { all, open: !!all.find(p => p.id === MAIN)?.made && (card.already === true || !!(await plan(made || undefined))?.already) };
  };
  const refresh = () => read().then(r => { if (!r) return; setPlaces(r.all); setChosen(r.all.filter(p => p.id !== MAIN).map(p => p.id)); setView(r.open ? "ready" : "list"); });
  useEffect(() => { void refresh(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [client, lang]);

  if (!places) return null;
  const more = places.filter(p => !p.made && p.id !== MAIN);
  const toggle = (id: string) => setChosen(c => (c.includes(id) ? c.filter(x => x !== id) : [...c, id]));
  return (
    <section className="channels-panel channels-group" data-part="wa-groups" data-view={view}>
      <h2 className="channels-group-title">{wa(lang, "groups.title")}</h2>
      {view === "ready" ? (
        <>
          <ul className="channels-topics">
            {places.filter(p => p.made).map(p => <li key={p.id} className="wa-row"><span>{p.name}</span><span className="spaces-hint">{wa(lang, p.id === MAIN ? "groups.main" : "groups.agent")}</span></li>)}
          </ul>
          <p className="spaces-hint">{wa(lang, "groups.closed")}</p>
          {more.length > 0 && <p><button type="button" className="channels-back" data-act="add-group" onClick={() => { setChosen(places.filter(p => p.made && p.id !== MAIN).map(p => p.id)); setView("list"); }}>{wa(lang, "groups.add")}</button></p>}
        </>
      ) : view === "list" ? (
        <>
          <p>{wa(lang, "groups.lead")}</p>
          <ul className="channels-topics">
            {places.map(p => (
              <li key={p.id}>
                <label className="wa-check">
                  <input type="checkbox" checked={p.id === MAIN || chosen.includes(p.id)} disabled={p.id === MAIN || p.made} onChange={() => toggle(p.id)} />
                  <span>{p.name}</span>
                  <span className="spaces-hint">{wa(lang, p.id === MAIN ? "groups.main" : p.made ? "groups.made" : "groups.agent")}</span>
                </label>
              </li>
            ))}
          </ul>
          <p className="spaces-hint">{wa(lang, "groups.closed")}</p>
          <p><button type="button" className="setup-button" data-act="make-groups" disabled={!chosen.length} onClick={() => setView("making")}>{wa(lang, "groups.make")}</button></p>
        </>
      ) : (
        <>
          <ConnectCard client={client} lang={lang} executor={TOPICS} args={{ channel: "whatsapp", agents: chosen.join(",") }} inputs={NONE} start onReady={r => { if (r) void refresh(); }} />
          <p><button type="button" className="channels-back" data-act="back" onClick={() => void refresh()}>{wa(lang, "leave")}</button></p>
        </>
      )}
    </section>
  );
}
