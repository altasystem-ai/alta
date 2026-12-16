// System › Channels, Sources, Accounts: the machine's connections of one kind, drawn by the UI library's
// <alta-connection-list> over the document the window read (alta.system/1 `connections`, RFC 0031). Here, only the
// page's words around it and what an action opens: a connection's own page (connection-pages.ts) for the rows that
// have one ("Connect", then "Manage"), a todo's step opens Setup on it (`#setup/<chart>/<step>`), a
// connector chart's "Manage" its page (`#charts/<chart>`), its "Connect" the drawer that adds it (`#charts/<chart>/add`);
// an account's Connect and a sign-in's Renew the page's sign-in drawer (`signin`, SigninDrawer.tsx).
import { useEffect, useRef } from "react";
import type { CatalogChart, SystemDocument } from "@altasystem/ui-core";
import { CONNECTION_VIEWS, systemHash, type ConnectionView } from "../chrome/pages";
import { resumeHash } from "./resume";
import { connectionPageOf } from "./connection-pages";
import { tr, type Key, type Lang } from "../i18n/strings";
import "./accounts.css";

type ListEl = HTMLElement & { pages?: readonly string[]; view?: { doc: SystemDocument | null; catalog: CatalogChart[] } };

/** Where an action of the list goes. */
export function actionHash(d: { do?: string; chart?: string; step?: string; space?: string; connection?: string }, connections?: SystemDocument["connections"]): string | undefined {
  if (!d.chart) return undefined;
  if (d.do === "step" && d.step) return resumeHash({ chart: d.chart, step: d.step, space: d.space, connection: d.connection }, connections);
  if (d.do === "open") return `#charts/${d.chart}`;
  if (d.do === "add") return `#charts/${d.chart}/add`;
  return undefined;
}

/** A sign-in the list asks to play alone (Connect, Renew; RFC 0038 §5): its action, and the connection and sign-in it is. */
export interface SigninAsk { id: string; use: string; args: Record<string, unknown>; signin?: string }

/**
 * `action`: the button beside the title (AccountsPage.tsx: add one); `aside`: what goes beside the list (the accounts'
 * defaults); `signin`: what plays a sign-in alone (the page's drawer).
 */
export function ConnectionsPage({ view, lang, doc, catalog, action, aside, signin }: {
  view: ConnectionView; lang: Lang; doc: SystemDocument | null; catalog: CatalogChart[]; action?: React.ReactNode; aside?: React.ReactNode;
  signin?: (ask: SigninAsk) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const el = useRef<ListEl | null>(null);
  const viewRef = useRef(view);
  viewRef.current = view;
  const signinRef = useRef(signin);
  signinRef.current = signin;
  useEffect(() => {
    const list = document.createElement("alta-connection-list") as ListEl;
    const onAction = (e: Event) => {
      const d = (e as CustomEvent<{ id?: string; do?: string; chart?: string; step?: string; space?: string; connection?: string; use?: string; args?: Record<string, unknown>; signin?: string }>).detail ?? {};
      if (d.do === "page") {
        if (d.id) location.hash = systemHash({ view: viewRef.current, connection: d.id });
        return;
      }
      if (d.do === "signin") {
        if (d.id && d.use && d.args) signinRef.current?.({ id: d.id, use: d.use, args: d.args, ...(d.signin ? { signin: d.signin } : {}) });
        return;
      }
      const to = actionHash(d, el.current?.view?.doc?.connections);
      if (to) location.hash = to;
    };
    list.addEventListener("alta-connection-action", onAction);
    // A row whose connection has a page of its own (connection-pages.ts) opens it, as its "Set up" link does; its own
    // buttons and links keep theirs.
    const onClick = (e: Event) => {
      const at = e.target as HTMLElement | null;
      if (!at || at.closest("button, a")) return;
      const row = at.closest<HTMLElement>('[data-part="row"][data-id]');
      const id = row?.dataset.id;
      if (!id || row?.dataset.status === "soon" || !connectionPageOf(id)) return;
      location.hash = systemHash({ view: viewRef.current, connection: id });
    };
    list.addEventListener("click", onClick);
    box.current!.append(list);
    el.current = list;
    return () => { list.removeEventListener("alta-connection-action", onAction); list.removeEventListener("click", onClick); list.remove(); el.current = null; };
  }, []);
  useEffect(() => { el.current?.setAttribute("kind", CONNECTION_VIEWS[view]); }, [view]);
  useEffect(() => { el.current?.setAttribute("lang", lang); }, [lang]);
  useEffect(() => { if (el.current) el.current.view = { doc, catalog }; }, [doc, catalog]);
  // The connections that have a page of their own (connection-pages.ts): their row's button opens it.
  const pageIds = (doc?.connections ?? []).filter(c => connectionPageOf(c.id)).map(c => c.id).join(" ");
  useEffect(() => { if (el.current) el.current.pages = pageIds ? pageIds.split(" ") : []; }, [pageIds]);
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
      {own.length > 0 && <style>{own.map(c => `.system-connections [data-part="row"][data-id="${c.id}"]`).join(", ")}{" { cursor: pointer; }"}</style>}
      <div className="system-connections-wrap" data-aside={aside ? "" : undefined}>
        <div className="system-connections" ref={box} />
        {aside}
      </div>
    </>
  );
}
