// Settings › Accounts: the AIs on the left (connected, then available), the one picked on the right with its accounts in
// their order of use (RFC 0039 §1). Everything shown is the document's (alta.system/1 §3b `connections[].accounts`):
// the order, each account's state, which one is in use. Adding, reconnecting, moving and removing an account each run
// their executor (account.add, account.add with the account, account.order, account.remove) behind its plan card, in
// the page's drawer; nothing runs before the owner agrees. An account the machine keeps no login of yet (an empty list)
// is connected by adding its first one. The rotation is the runtime's own: switch at the limit, come back to the first as soon as
// its limit resets; when all are at their limit, each agent's own fallback decides (on the agent's page).
import { useEffect, useRef, useState } from "react";
import { connectionGroups, createRunStore, type AltaClient, type CatalogChart, type ConnectionRowView, type SystemDocument } from "@altasystem/ui-core";
import { systemHash } from "../chrome/pages";
import { textIn, type Lang } from "../i18n/strings";
import { actionHash, type SigninAsk } from "./ConnectionsPage";
import { Drawer } from "./Drawer";
import { t, type Key } from "./strings-accounts";
import "./accounts.css";

type Account = NonNullable<SystemDocument["connections"][number]["accounts"]>[number];
/** An executor played in the drawer: its id and arguments, and the words of its title. */
export interface AccountRun { executor: "account.add" | "account.order" | "account.remove"; args: Record<string, string>; title: string }

/** The provider id of a connection `provider/<id>`. */
const providerOf = (id: string) => (id.startsWith("provider/") ? id.slice("provider/".length) : undefined);

export function AccountsMaster({ lang, doc, catalog, selected, signin, run }: {
  lang: Lang; doc: SystemDocument | null; catalog: CatalogChart[]; selected?: string; signin(ask: SigninAsk): void; run(r: AccountRun): void;
}) {
  const groups = connectionGroups({ doc, catalog }, "account");
  const rows = groups.flatMap(g => g.rows);
  const pick = rows.find(r => r.id === selected) ?? groups.find(g => g.group === "connected")?.rows[0] ?? rows[0];
  const conn = pick ? doc?.connections.find(c => c.id === pick.id) : undefined;
  return (
    <div className="acc-md" data-part="accounts">
      <nav className="acc-list" aria-label={t(lang, "md.connected")}>
        {groups.map(g => (
          <div key={g.group} data-group={g.group}>
            <h2 className="acc-group">{t(lang, g.group === "connected" ? "md.connected" : "md.available")}</h2>
            <ul>
              {g.rows.map(r => {
                const n = doc?.connections.find(c => c.id === r.id)?.accounts?.length;
                return (
                  <li key={r.id}>
                    <a href={systemHash({ view: "accounts", connection: r.id })} data-id={r.id} aria-current={r.id === pick?.id ? "page" : undefined} data-soon={r.status === "soon" ? "" : undefined}>
                      <span className="acc-name">{textIn(r.title, lang)}</span>
                      {n ? <span className="acc-count">{n}</span> : null}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <section className="acc-detail" aria-live="polite">
        {pick ? <Detail lang={lang} row={pick} accounts={conn?.accounts} signin={signin} run={run} connections={doc?.connections} /> : <p className="system-quiet">{t(lang, "md.pick")}</p>}
      </section>
    </div>
  );
}

function Detail({ lang, row, accounts, signin, run, connections }: {
  lang: Lang; row: ConnectionRowView; accounts?: Account[]; signin(ask: SigninAsk): void; run(r: AccountRun): void; connections?: SystemDocument["connections"];
}) {
  const title = textIn(row.title, lang);
  const provider = providerOf(row.id);
  const n = row.usedBy.length;
  const time = (iso: string) => new Date(iso).toLocaleString(lang, { weekday: "short", hour: "2-digit", minute: "2-digit" });
  const order = (ids: string[]) => provider && run({ executor: "account.order", args: { provider, order: ids.join(",") }, title: t(lang, "md.run.order", { title }) });
  const move = (i: number, by: -1 | 1) => {
    if (!accounts) return;
    const ids = accounts.map(a => a.id);
    [ids[i], ids[i + by]] = [ids[i + by], ids[i]];
    order(ids);
  };
  const act = row.action;
  // A list, even empty, says the agents reach this AI only through the logins the machine keeps of it: connecting it
  // adds one of those (account.add), never another program's own sign-in.
  const kept = Array.isArray(accounts) && !!provider;
  const add = (first: boolean) => provider && run({ executor: "account.add", args: { provider }, title: t(lang, first ? "md.run.first" : "md.run.add", { title }) });
  const reconnect = (a: Account) => {
    if (!provider) return;
    // A sign-in of another program (Claude Code, Codex): that program's own sign-in, played alone.
    if (a.id.includes(":route-")) { signin({ id: row.id, use: "llm.signin", args: { mind: provider } }); return; }
    run({ executor: "account.add", args: { provider, account: a.id }, title: t(lang, "md.run.reconnect", { title }) });
  };
  const remove = (a: Account) => provider && run({ executor: "account.remove", args: { provider, account: a.id }, title: t(lang, accounts?.length === 1 ? "md.run.removeLast" : "md.run.remove", { title }) });
  const connect = () => {
    if (kept) { add(true); return; }
    if (!act) return;
    if (act.do === "signin") { signin({ id: row.id, use: act.use, args: act.args }); return; }
    const to = act.do === "page" ? systemHash({ view: "accounts", connection: row.id }) : actionHash(act as never, connections);
    if (to) location.hash = to;
  };
  return (
    <>
      <div className="acc-head">
        <h2 className="acc-title">{title}</h2>
        {row.group === "connected" && <span className="system-quiet">{n === 0 ? t(lang, "md.usedBy0") : n === 1 ? t(lang, "md.usedBy1") : t(lang, "md.usedBy", { n: String(n) })}</span>}
      </div>
      {row.group !== "connected" ? (
        <>
          {row.detail && <p className="system-quiet">{textIn(row.detail, lang)}</p>}
          {kept && <p className="system-quiet" data-part="no-account">{t(lang, "md.noneYet", { title })}</p>}
          {(kept || act) && row.status !== "soon" && <button type="button" className="sys-primary" data-act="connect" onClick={connect}>{t(lang, "md.connect")}</button>}
        </>
      ) : accounts?.length ? (
        <>
          <div className="acc-sec"><h3>{t(lang, "md.accounts", { n: String(accounts.length) })}</h3><span className="system-quiet">{t(lang, "md.orderNote")}</span></div>
          <ol className="acc-accounts">
            {accounts.map((a, i) => (
              <li key={a.id} data-account={a.id} data-state={a.state}>
                <span className="acc-rank">{i + 1}</span>
                <span className="acc-who"><b>{a.who}</b>{a.plan && <small>{a.plan}</small>}</span>
                <span className="acc-state" data-state={a.state}>{t(lang, `md.state.${a.state}` as Key)}{a.until ? ` · ${t(lang, "md.until", { time: time(a.until) })}` : ""}</span>
                <span className="acc-acts">
                  <button type="button" className="acc-icon" disabled={i === 0} aria-label={t(lang, "md.up", { who: a.who })} onClick={() => move(i, -1)}>↑</button>
                  <button type="button" className="acc-icon" disabled={i === accounts.length - 1} aria-label={t(lang, "md.down", { who: a.who })} onClick={() => move(i, 1)}>↓</button>
                  {provider && (
                    <>
                      <button type="button" className="system-link" data-act="reconnect" aria-label={t(lang, "md.reconnectLabel", { who: a.who })} onClick={() => reconnect(a)}>{t(lang, "md.reconnect")}</button>
                      <button type="button" className="system-link" data-act="remove" aria-label={t(lang, "md.removeLabel", { who: a.who })} onClick={() => remove(a)}>{t(lang, "md.remove")}</button>
                    </>
                  )}
                </span>
              </li>
            ))}
          </ol>
          {provider && (
            <button type="button" className="acc-another" data-act="add-account" onClick={() => add(false)}>
              <span aria-hidden="true">+</span> {t(lang, "md.addAnother", { title })}
            </button>
          )}
          <div className="acc-sec"><h3>{t(lang, "md.rotation")}</h3></div>
          <dl className="acc-rotation">
            <div><dt>{t(lang, "md.switch")}</dt><dd>{t(lang, "md.switchWhen")}</dd></div>
            <div><dt>{t(lang, "md.back")}</dt><dd>{t(lang, "md.backWhen")}</dd></div>
            <div><dt>{t(lang, "md.full")}</dt><dd>{t(lang, "md.fullWhen")}</dd></div>
          </dl>
        </>
      ) : kept ? (
        <>
          <p data-part="no-account">{t(lang, "md.noneYet", { title })}</p>
          {n > 0 && <p className="system-quiet">{t(lang, "md.noneStopped", { title })}</p>}
          <button type="button" className="sys-primary" data-act="add-account" onClick={() => add(true)}>{t(lang, "md.run.first", { title })}</button>
        </>
      ) : (
        <>
          <p>{t(lang, "md.one")}</p>
          <p className="system-quiet">{t(lang, "md.oneNote")}</p>
        </>
      )}
    </>
  );
}

/** One account executor played alone: its plan card, then its run. Closing reloads the page. */
export function AccountRunDrawer({ open, lang, client, onClose, crumb, prove }: { open: AccountRun; lang: Lang; client: AltaClient; onClose(): void; crumb: string; prove?: () => Promise<"pass" | "fail" | "unverifiable"> }) {
  const box = useRef<HTMLDivElement>(null);
  const key = JSON.stringify([open.executor, open.args]);
  useEffect(() => {
    const at = box.current;
    if (!at) return;
    const [executor, args] = JSON.parse(key) as [string, Record<string, unknown>];
    const store = createRunStore({ client, target: { executor, args }, auto: true, ...(prove ? { prove } : {}) });
    const card = document.createElement("alta-plan-card") as HTMLElement & { store?: unknown };
    // Brief: the card's own sentence and its notice (what stops, what signs out) are said above the action, the command
    // and what it writes under "Details".
    card.dataset.part = "plan"; card.setAttribute("lang", lang); card.setAttribute("no-title", ""); card.setAttribute("density", "brief");
    const progress = document.createElement("alta-run-progress") as HTMLElement & { store?: unknown };
    progress.dataset.part = "progress"; progress.setAttribute("lang", lang);
    card.store = store; progress.store = store;
    at.replaceChildren(card, progress);
    return () => { store.stop(); at.replaceChildren(); };
  }, [key, lang, client]);
  return (
    <Drawer name="account-run" label={open.title} crumb={crumb} title={open.title} onClose={onClose}
      foot={<button type="button" className="sys-primary" data-act="account-done" onClick={onClose}>{t(lang, "md.run.done")}</button>}>
      <div className="sys-signin" ref={box} />
    </Drawer>
  );
}
