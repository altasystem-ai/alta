// What a channel's page opens on once the machine's document says its connection holds (connected and healthy):
// each workspace's agents that talk there, and one button that opens the steps for other agents. A connection that
// answers is never played again by "Manage". It reads the document's spaces and their catalogs; it computes nothing
// of the machine's state.
import { useEffect, useState } from "react";
import type { SpaceCatalogSource } from "@altasystem/ui-core";
import type { Lang } from "../../i18n/strings";
import { systemHash } from "../../chrome/pages";
import type { ConnectionPageProps } from "../connection-pages";
import { talkersOf } from "./TelegramPage";
import { spaceName, t } from "./strings";

/** Whether the document says the connection holds. */
export const holdsIn = (doc: ConnectionPageProps["doc"], connection: string): boolean => {
  const c = doc.connections.find(x => x.id === connection);
  return c?.status === "connected" && c.health === "healthy";
};

export function ConnectedChannel({ lang, doc, catalog, provider, name, lead, onAdd }: {
  lang: Lang; doc: ConnectionPageProps["doc"]; catalog: SpaceCatalogSource; provider: string; name: string; lead: string; onAdd: () => void;
}) {
  const spaces = doc.spaces;
  const [on, setOn] = useState<{ space: string; agents: string[] }[]>();
  useEffect(() => {
    let gone = false;
    void Promise.all(spaces.map(async s => ({ space: s.id, agents: talkersOf(await catalog.catalog(s.id).catch(() => []), lang, s.id).filter(x => x.provider === provider).map(x => x.title) })))
      .then(rows => { if (!gone) setOn(rows.filter(r => r.agents.length)); });
    return () => { gone = true; };
  }, [spaces, catalog, lang, provider]);
  return (
    <div data-channel={provider}>
      <p className="eyebrow"><a className="link" href={systemHash({ view: "channels" })}>{t(lang, "tg.eyebrow")}</a></p>
      <h1>{name}</h1>
      <p className="lead">{lead}</p>
      <section className="channels-panel" data-part="connected">
        {on === undefined ? <p className="spaces-hint" role="status">{t(lang, "loading")}</p>
          : on.length === 0 ? <p className="spaces-hint">{t(lang, "ch.on.none", { name })}</p>
          : on.map(r => (
            <div key={r.space} data-space={r.space}>
              <p className="spaces-label">{spaceName(spaces.find(s => s.id === r.space), lang, r.space)}</p>
              <p className="spaces-hint">{r.agents.join(", ")}</p>
            </div>
          ))}
      </section>
      <p className="channels-after"><button type="button" className="setup-button" data-act="add" onClick={onAdd}>{t(lang, "ch.on.add")}</button></p>
      <p><a className="link" href={systemHash({ view: "channels" })}>{t(lang, "tg.close")}</a></p>
    </div>
  );
}
