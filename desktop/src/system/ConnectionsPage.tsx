// System › Channels, Sources, Accounts: the machine's connections of one kind, drawn by the UI library's
// <alta-connection-list> over the document the window read (alta.system/1 `connections`, RFC 0031). Here, only the
// page's words around it and what an action opens: a todo's step opens Setup on it (`#setup/<chart>/<step>`), a
// connector chart's "Manage" its page (`#charts/<chart>`), its "Connect" the drawer that adds it (`#charts/<chart>/add`).
import { useEffect, useRef } from "react";
import type { CatalogChart, SystemDocument } from "@altasystem/ui-core";
import { CONNECTION_VIEWS, setupHash, systemHash, type ConnectionView } from "../chrome/pages";
import { connectionPageOf } from "./connection-pages";
import { tr, type Key, type Lang } from "../i18n/strings";
import "./accounts.css";

type ListEl = HTMLElement & { view?: { doc: SystemDocument | null; catalog: CatalogChart[] } };

/** Where an action of the list goes. */
export function actionHash(d: { do?: string; chart?: string; step?: string; space?: string }): string | undefined {
  if (!d.chart) return undefined;
  if (d.do === "step" && d.step) return setupHash(d.chart, d.step, d.space);
  if (d.do === "open") return `#charts/${d.chart}`;
  if (d.do === "add") return `#charts/${d.chart}/add`;
  return undefined;
}

/** `action`: the button beside the title (AccountsPage.tsx: add one); `aside`: what goes beside the list (the accounts' defaults). */
export function ConnectionsPage({ view, lang, doc, catalog, action, aside }: {
  view: ConnectionView; lang: Lang; doc: SystemDocument | null; catalog: CatalogChart[]; action?: React.ReactNode; aside?: React.ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const el = useRef<ListEl | null>(null);
  useEffect(() => {
    const list = document.createElement("alta-connection-list") as ListEl;
    const onAction = (e: Event) => {
      const to = actionHash((e as CustomEvent<{ do?: string; chart?: string; step?: string; space?: string }>).detail ?? {});
      if (to) location.hash = to;
    };
    list.addEventListener("alta-connection-action", onAction);
    box.current!.append(list);
    el.current = list;
    return () => { list.removeEventListener("alta-connection-action", onAction); list.remove(); el.current = null; };
  }, []);
  useEffect(() => { el.current?.setAttribute("kind", CONNECTION_VIEWS[view]); }, [view]);
  useEffect(() => { el.current?.setAttribute("lang", lang); }, [lang]);
  useEffect(() => { if (el.current) el.current.view = { doc, catalog }; }, [doc, catalog]);
  // The connections of this page that have a page of their own (connection-pages.ts): a way to it.
  const own = (doc?.connections ?? []).filter(c => c.kind === CONNECTION_VIEWS[view] && c.status !== "soon" && connectionPageOf(c.id));
  return (
    <>
      <p className="eyebrow">{tr(lang, "system.crumb", { page: tr(lang, `nav.system.${view}` as Key) })}</p>
      <div className="system-head">
        <h1>{tr(lang, `system.${view}.title` as Key)}</h1>
        {action}
      </div>
      <p className="lead">{tr(lang, `system.${view}.lead` as Key)}</p>
      {own.length > 0 && (
        <p className="system-connection-pages">
          {own.map(c => <a key={c.id} className="setup-button" data-connection={c.id} href={systemHash({ view, connection: c.id })}>{tr(lang, "system.connection.open", { title: c.title[lang] })}</a>)}
        </p>
      )}
      <div className="system-connections-wrap" data-aside={aside ? "" : undefined}>
        <div className="system-connections" ref={box} />
        {aside}
      </div>
    </>
  );
}
