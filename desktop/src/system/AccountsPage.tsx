// System › Sources and System › Accounts: the list of the connections of the kind (ConnectionsPage), with the button
// that adds one (a drawer of those this machine can take: AddDrawer). An account is chosen model by model: Accounts
// shows no defaults beside the list. Machine says the defaults of the machine's own parts (WhichDoesWhat), each with
// its "Change": a default's opens the drawer that changes it for every agent that follows it (ChangeDrawer); an
// agent's own opens its chart's own change of that need (`#setup/<chart>/need-<need>`).
import { useCallback, useState } from "react";
import { accountsView, providerSection, providerTitle, tierWords, type AltaClient, type CatalogChart, type SystemDocument, type SystemSource } from "@altasystem/ui-core";
import { setupHash } from "../chrome/pages";
import { AccountRunDrawer, AccountsMaster, type AccountRun } from "./AccountsMaster";
import { textIn, tr, type Lang } from "../i18n/strings";
import { AddDrawer } from "./AddDrawer";
import { ChangeDrawer } from "./ChangeDrawer";
import { ConnectionsPage, type SigninAsk } from "./ConnectionsPage";
import { SigninDrawer, type SigninOpen } from "./SigninDrawer";
import { nameOf } from "./accounts-words";
import { t, type Key } from "./strings-accounts";

type Kind = Parameters<typeof ChangeDrawer>[0]["kind"];
type Open = { drawer: "add" } | { drawer: "change"; kind: Kind; to?: string } | { drawer: "signin"; signin: SigninOpen } | { drawer: "run"; run: AccountRun; before: string[] } | null;

/** The ids of a mind's accounts in the machine's document. */
const accountIds = (doc: SystemDocument | null | undefined, provider: string | undefined): string[] =>
  (doc?.connections?.find(c => c.provider === provider && c.kind === "account")?.accounts ?? []).map(a => a.id);

export function SourcesOrAccounts({ view, lang, doc, catalog, source, reload, client, selected }: {
  view: "sources" | "accounts"; lang: Lang; doc: SystemDocument | null; catalog: CatalogChart[]; source: SystemSource; reload(): void; client: AltaClient;
  /** Accounts: the connection picked (`#system/accounts/<id>`). */
  selected?: string;
}) {
  const [open, setOpen] = useState<Open>(null);
  const close = useCallback(() => setOpen(null), []);
  // A sign-in played alone: its connection's title (or the sign-in's own, a site); closing reads the sign-ins again.
  const signin = useCallback((ask: SigninAsk) => {
    const c = doc?.connections?.find(x => x.id === ask.id);
    if (!c) return;
    const s = ask.signin ? c.signins?.find(x => x.id === ask.signin) : undefined;
    setOpen({ drawer: "signin", signin: { use: ask.use, args: ask.args, title: s && c.id.startsWith("sites/") ? s.title : c.title, renew: s ? s.state !== "missing" : c.status === "connected", at: { connection: c.id, ...(ask.signin ? { signin: ask.signin } : {}) } } });
  }, [doc]);
  const closeSignin = useCallback(() => {
    setOpen(null);
    // What the sign-in just changed is already in the document; every other sign-in is read again behind.
    reload();
    source.checkSignins?.().then(reload, reload);
  }, [source, reload]);
  const addLabel = view === "accounts" ? t(lang, "accounts.add") : t(lang, "sources.add");
  // The sign-ins of these connections read again now (RFC 0038 §3): only when one of them lists sign-ins.
  const [checking, setChecking] = useState<"idle" | "busy" | "done" | "failed">("idle");
  const kind = view === "accounts" ? "account" : "source";
  const signed = (doc?.connections ?? []).some(c => c.kind === kind && c.signins?.length);
  const check = useCallback(() => {
    if (!source.checkSignins) return;
    setChecking("busy");
    source.checkSignins().then(() => { setChecking("done"); reload(); }, () => setChecking("failed"));
  }, [source, reload]);
  const action = (
    <span className="sys-actions">
      {signed && source.checkSignins && (
        <button type="button" className="sys-secondary" data-act="check-signins" disabled={checking === "busy"} onClick={check}>
          {t(lang, checking === "busy" ? "signins.checking" : "signins.check")}
        </button>
      )}
      <button type="button" className="sys-primary sys-add" data-act="add" onClick={() => setOpen({ drawer: "add" })}><span aria-hidden="true">+</span> {addLabel}</button>
      {checking === "failed" && <span className="system-quiet" role="alert">{t(lang, "signins.failed")}</span>}
      {checking === "done" && <span className="system-quiet" role="status" data-part="signins-checked">{t(lang, "signins.checked", { time: new Date().toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" }) })}</span>}
    </span>
  );
  // The proof of a run: an add, a login the document did not hold when it opened (the runtime's logins read again
  // first); a reconnect, that login signed in; an order or a removal, its run.
  const proveRun = useCallback(async (): Promise<"pass" | "fail" | "unverifiable"> => {
    if (open?.drawer !== "run" || open.run.executor !== "account.add") return "pass";
    if (!source.checkAccounts) return "unverifiable";
    await source.checkAccounts().catch(() => undefined);
    const doc = await source.system().catch(() => null);
    // A reconnect: that login is there and signed in.
    const again = open.run.args.account;
    if (again) {
      const a = doc?.connections?.find(c => c.id === `provider/${open.run.args.provider}`)?.accounts?.find(x => x.id === again);
      return a && a.state !== "signed-out" ? "pass" : "fail";
    }
    const now = accountIds(doc, open.run.args.provider);
    return now.some(id => !open.before.includes(id)) ? "pass" : "fail";
  }, [open, source]);
  // Closing a run that changed an account: the runtime's logins read again first, so the list shown is the new one.
  const closeRun = useCallback(() => {
    setOpen(null);
    if (source.checkAccounts) source.checkAccounts().then(reload, reload); else reload();
  }, [source, reload]);
  const runCrumb = (() => {
    const c = doc?.connections?.find(x => x.id === selected) ?? doc?.connections?.find(x => x.kind === "account" && x.accounts?.length);
    return t(lang, "md.run.crumb", { title: c ? textIn(c.title, lang) : "" });
  })();
  return (
    <>
      {view === "accounts" ? (
        <>
          <p className="eyebrow">{tr(lang, "system.crumb", { page: tr(lang, "nav.system.accounts") })}</p>
          <div className="system-head"><h1>{tr(lang, "system.accounts.title")}</h1>{action}</div>
          <p className="lead">{tr(lang, "system.accounts.lead")}</p>
          <AccountsMaster lang={lang} doc={doc} catalog={catalog} selected={selected} signin={signin} run={r => setOpen({ drawer: "run", run: r, before: accountIds(doc, r.args.provider) })} />
        </>
      ) : <ConnectionsPage view={view} lang={lang} doc={doc} catalog={catalog} action={action} signin={signin} />}
      {open?.drawer === "run" && <AccountRunDrawer open={open.run} lang={lang} client={client} crumb={runCrumb} onClose={closeRun} prove={proveRun} />}
      {open?.drawer === "signin" && <SigninDrawer open={open.signin} lang={lang} client={client} source={source} onClose={closeSignin} />}
      {open?.drawer === "add" && (
        <AddDrawer kind={view === "accounts" ? "account" : "source"} lang={lang} doc={doc} catalog={catalog} onClose={close}
          use={(kind, to) => setOpen({ drawer: "change", kind: kind as Kind, to })} />
      )}
      {open?.drawer === "change" && <ChangeDrawer kind={open.kind} to={open.to} lang={lang} client={client} source={source} doc={doc} catalog={catalog} onClose={close} onDone={reload} />}
    </>
  );
}

/**
 * Which does what, then the agents that keep their own, for the parts of the machine (a local model, a dedicated
 * browser or database, who ranks the memory's search) on Machine: the document's words, a "Change" on each. Nothing when no default goes to one.
 */
export function WhichDoesWhat({ lang, doc, catalog, change }: { lang: Lang; doc: SystemDocument | null; catalog: CatalogChart[]; change(kind: Kind): void }) {
  const all = accountsView(doc, catalog);
  // Who ranks the memory's search is a setting of the memory, on this machine, whichever service it goes to.
  const here = (x: { kind: string; provider?: string }) => x.kind === "rerank" || (!!x.provider && providerSection(x.provider) === "machine");
  const v = { defaults: all.defaults.filter(here), own: all.own.filter(here) };
  if (!v.defaults.length && !v.own.length) return null;
  const said = (title: unknown, tier: unknown) => [textIn(title as never, lang), textIn(tierWords(tier as never), lang)].filter(Boolean).join(" · ");
  const kinds = [...new Set(v.own.map(o => t(lang, `kind.${o.kind}` as Key)))].join(lang === "fr" ? " », « " : "”, “");
  return (
    <div className="sys-which">
      <section className="system-section sys-which-sec" aria-labelledby="sys-which-machine">
        <h2 className="system-sec" id="sys-which-machine">{t(lang, "accounts.which")}</h2>
        {v.defaults.length ? (
          <dl className="system-kv">
            {v.defaults.map(d => (
              <div className="system-kv-row" key={d.kind} data-kind={d.kind}>
                <dt>{t(lang, `kind.${d.kind}` as Key)}</dt>
                <dd>{d.provider ? said(d.title, d.tier) : <span className="system-quiet">{t(lang, "accounts.none")}</span>}</dd>
                <dd className="system-kv-act">
                  <button type="button" className="system-link" aria-label={t(lang, "accounts.changeLabel", { kind: t(lang, `kind.${d.kind}` as Key) })} onClick={() => change(d.kind as Kind)}>
                    {t(lang, "accounts.change")}
                  </button>
                </dd>
              </div>
            ))}
          </dl>
        ) : <p className="system-quiet">{t(lang, "accounts.whichNone")}</p>}
      </section>
      {v.own.length > 0 && <section className="system-section sys-which-sec" aria-labelledby="sys-own-machine">
        <h2 className="system-sec" id="sys-own-machine">{t(lang, "accounts.own")}</h2>
        <dl className="system-kv">
          {v.own.map(o => {
            const agent = nameOf(o.ref, doc, catalog, lang);
            return (
              <div className="system-kv-row" key={`${o.ref}/${o.need}`} data-instance={o.ref} data-need={o.need}>
                <dt>{agent}</dt>
                <dd>{said(o.providerTitle ?? providerTitle(o.provider), o.tier)}<small className="sys-why">{t(lang, `why.${o.why}` as Key)}</small></dd>
                <dd className="system-kv-act">
                  <a className="system-link" href={setupHash(o.chart, `need-${o.need}`, o.ref.split("/")[0])} aria-label={t(lang, "accounts.changeOwn", { agent })}>{t(lang, "accounts.change")}</a>
                </dd>
              </div>
            );
          })}
        </dl>
        <p className="system-quiet system-note">{t(lang, "accounts.ownNote", { kind: kinds })}</p>
      </section>}
    </div>
  );
}
