// System: the settings of the machine, on one route each (desktop/src/chrome/pages.ts systemRouteOf): the overview
// (#system), Channels, Sources, Accounts (#system/<channels|sources|accounts>), Notifications (#system/notifications, desktop/src/alerts/), Machine (#system/machine), and what runs
// object by object (#system/objects). A connection's own page (#system/<page>/<connection id>…) is the one
// connection-pages.ts registers for it, else its row alone with the way back.
//
// The frame reads the window's document (alta.system/1, read once for the window: the left bar reads the same one)
// and the catalog (GET /api/charts, for the titles of charts); a page never computes the machine's state from them.
import { useCallback, useEffect, useState } from "react";
import type { CatalogChart, SystemDocument, SystemSource } from "@altasystem/ui-core";
import { CONNECTION_VIEWS, systemHash, type SystemRoute } from "../chrome/pages";
import { pressUpdate, readUpdate, type Update } from "../chrome/update";
import { tr, type Key, type Lang } from "../i18n/strings";
import type { Session } from "../journey/session";
import { NotificationsPage } from "../alerts/NotificationsPage";
import { alertsSourceOf } from "../alerts/source";
import { SourcesOrAccounts } from "./AccountsPage";
import { connectionPageOf } from "./connection-pages";
import { ConnectionsPage } from "./ConnectionsPage";
import { MachinePage } from "./MachinePage";
import { ObjectsPage } from "./ObjectsPage";
import { OverviewPage } from "./OverviewPage";
import { StoppedRepairs } from "./StoppedRepairs";
import type { SystemDoc } from "./source";
import type { Rest } from "../setup/rest";

export function SystemFrame({ session, lang, setLang, route, system, source, reload, go, rest }: {
  session: Session; lang: Lang; setLang(l: Lang): void; route: SystemRoute; system: SystemDoc; source: SystemSource; reload(): void;
  go(page: "setup", chart?: string, step?: string): void;
  /** What still installs in the background. */ rest?: Rest;
}) {
  const [catalog, setCatalog] = useState<CatalogChart[]>([]);
  const [update, setUpdate] = useState<Update | null>(null);
  useEffect(() => {
    let gone = false;
    source.charts().then(c => { if (!gone) setCatalog(c); }, () => {});
    readUpdate(session.token).then(u => { if (!gone) setUpdate(u); });
    return () => { gone = true; };
  }, [source, session]);
  const check = useCallback(async () => {
    if (!session.token) return;
    setUpdate((await pressUpdate(session.token, "check")) ?? (await readUpdate(session.token)));
  }, [session]);

  const doc: SystemDocument | undefined = system.state === "ready" ? system.doc : undefined;
  let body: React.ReactNode;
  if (route.view === "notifications") body = <NotificationsPage lang={lang} source={alertsSourceOf(session)} tail={route.tail} doc={doc} />;
  else if (route.view === "objects") body = <ObjectsPage session={session} lang={lang} go={go} />;
  else if (system.state === "loading") body = <p className="system-quiet" role="status">{tr(lang, "system.loading")}</p>;
  else if (system.state === "error") body = <><p className="system-error" role="alert">{tr(lang, "system.error")}</p><button type="button" className="system-button" onClick={reload}>{tr(lang, "system.retry")}</button></>;
  else if (route.view === "accounts") body = <SourcesOrAccounts view="accounts" lang={lang} doc={doc ?? null} catalog={catalog} source={source} reload={reload} client={session.client} selected={route.connection} />;
  else if (route.view in CONNECTION_VIEWS && route.connection) body = <ConnectionOne session={session} lang={lang} route={route as SystemRoute & { connection: string }} doc={doc} catalog={catalog} source={source} reload={reload} />;
  else if (route.view === "sources") body = <SourcesOrAccounts view="sources" lang={lang} doc={doc ?? null} catalog={catalog} source={source} reload={reload} client={session.client} />;
  else if (route.view in CONNECTION_VIEWS) body = <ConnectionsPage view={route.view as keyof typeof CONNECTION_VIEWS} lang={lang} doc={doc ?? null} catalog={catalog} />;
  else if (!doc) body = <p className="notice" role="note">{tr(lang, "system.unread")}</p>;
  else if (route.view === "machine") body = <MachinePage session={session} lang={lang} setLang={setLang} doc={doc} catalog={catalog} update={update} check={check} source={source} reload={reload} />;
  else body = <OverviewPage lang={lang} doc={doc} catalog={catalog} update={update} rest={rest} />;

  return (
    <main className="main system" id="system" data-view={route.view}>
      <div className="page page-wide">
        {system.state === "ready" && system.demo && route.view !== "objects" && <p className="notice" role="note">{tr(lang, "system.demo")}</p>}
        {doc && route.view !== "objects" && <StoppedRepairs doc={doc} lang={lang} token={session.token} />}
        {body}
      </div>
    </main>
  );
}

/** One connection's page: the one registered for it, else its row alone, with the way back to its list. */
function ConnectionOne({ session, lang, route, doc, catalog, source, reload }: {
  session: Session; lang: Lang; route: SystemRoute & { connection: string }; doc?: SystemDocument; catalog: CatalogChart[]; source: SystemSource; reload(): void;
}) {
  const view = route.view as keyof typeof CONNECTION_VIEWS;
  const back = <p className="system-back"><a href={systemHash({ view })}>{tr(lang, "system.connection.back", { page: tr(lang, `nav.system.${view}` as Key) })}</a></p>;
  const row = doc?.connections.find(c => c.id === route.connection);
  // Just started: the machine is not read yet, which says nothing of this connection.
  if (!doc) return <>{back}<p className="notice" role="note">{tr(lang, "system.unread")}</p></>;
  if (!row) return <>{back}<p className="notice" role="note">{tr(lang, "system.connection.missing")}</p></>;
  const own = connectionPageOf(route.connection);
  // One page per connection: from one's address to another's, what the first had decided (it holds) is not kept.
  if (own) return <own.Page key={route.connection} session={session} lang={lang} route={route} doc={doc} source={source} catalog={catalog} reload={reload} />;
  return (
    <>
      {back}
      <ConnectionsPage view={view} lang={lang} doc={{ ...doc, connections: [row] }} catalog={catalog} />
      <p className="system-quiet system-note">{tr(lang, "system.connection.noPage")}</p>
    </>
  );
}
