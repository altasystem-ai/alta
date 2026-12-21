// System › Sources and System › Accounts: the list of the connections of the kind (ConnectionsPage), with the button
// that adds one (a drawer of those this machine can take: AddDrawer), and, for the accounts, which provider does what
// by default and the agents that keep their own (the document's `defaults`, alta.system/1 §3d), each with its "Change":
// a default's opens the drawer that changes it for every agent that follows it (ChangeDrawer); an agent's own opens
// its chart's own change of that need (`#setup/<chart>/need-<need>`).
import { useCallback, useState } from "react";
import { accountsView, providerSection, providerTitle, tierWords, type AltaClient, type CatalogChart, type SystemDocument, type SystemSource } from "@altasystem/ui-core";
import { setupHash } from "../chrome/pages";
import { textIn, type Lang } from "../i18n/strings";
import { AddDrawer } from "./AddDrawer";
import { ChangeDrawer } from "./ChangeDrawer";
import { ConnectionsPage, type SigninAsk } from "./ConnectionsPage";
import { SigninDrawer, type SigninOpen } from "./SigninDrawer";
import { nameOf } from "./accounts-words";
import { t, type Key } from "./strings-accounts";

type Kind = Parameters<typeof ChangeDrawer>[0]["kind"];
type Open = { drawer: "add" } | { drawer: "change"; kind: Kind; to?: string } | { drawer: "signin"; signin: SigninOpen } | null;

export function SourcesOrAccounts({ view, lang, doc, catalog, source, reload, client }: {
  view: "sources" | "accounts"; lang: Lang; doc: SystemDocument | null; catalog: CatalogChart[]; source: SystemSource; reload(): void; client: AltaClient;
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
    if (source.checkSignins) source.checkSignins().then(reload, reload); else reload();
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
  const aside = view === "accounts" ? <WhichDoesWhat where="account" lang={lang} doc={doc} catalog={catalog} change={(kind: Kind) => setOpen({ drawer: "change", kind })} /> : undefined;
  return (
    <>
      <ConnectionsPage view={view} lang={lang} doc={doc} catalog={catalog} action={action} aside={aside} signin={signin} />
      {open?.drawer === "signin" && <SigninDrawer open={open.signin} lang={lang} client={client} source={source} onClose={closeSignin} />}
      {open?.drawer === "add" && (
        <AddDrawer kind={view === "accounts" ? "account" : "source"} lang={lang} doc={doc} catalog={catalog} onClose={close}
          use={(kind, to) => setOpen({ drawer: "change", kind: kind as Kind, to })} />
      )}
      {open?.drawer === "change" && <ChangeDrawer kind={open.kind} to={open.to} lang={lang} source={source} doc={doc} catalog={catalog} onClose={close} onDone={reload} />}
    </>
  );
}

/**
 * Which does what, then the agents that keep their own: the document's words, a "Change" on each. `where`: the
 * accounts' (an online service, or nothing chosen yet) on Accounts, the parts of the machine's (a local model, a
 * dedicated browser or database) on Machine; each provider's section is its connection's `kind` in the document.
 */
export function WhichDoesWhat({ where, lang, doc, catalog, change }: { where: "account" | "machine"; lang: Lang; doc: SystemDocument | null; catalog: CatalogChart[]; change(kind: Kind): void }) {
  const all = accountsView(doc, catalog);
  const sectionOf = (provider?: string) => (provider && providerSection(provider) === "machine" ? "machine" : "account");
  // The default channel has its own page (System › Channels, RFC 0039): never listed here.
  const v = { defaults: all.defaults.filter(d => d.kind !== "channel" && sectionOf(d.provider) === where), own: all.own.filter(o => o.kind !== "channel" && sectionOf(o.provider) === where) };
  if (where === "machine" && !v.defaults.length && !v.own.length) return null;
  const said = (title: unknown, tier: unknown) => [textIn(title as never, lang), textIn(tierWords(tier as never), lang)].filter(Boolean).join(" · ");
  const kinds = [...new Set(v.own.map(o => t(lang, `kind.${o.kind}` as Key)))].join(lang === "fr" ? " », « " : "”, “");
  return (
    <div className="sys-which">
      <section className="system-section sys-which-sec" aria-labelledby={`sys-which-${where}`}>
        <h2 className="system-sec" id={`sys-which-${where}`}>{t(lang, "accounts.which")}</h2>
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
      {(where === "account" || v.own.length > 0) && <section className="system-section sys-which-sec" aria-labelledby={`sys-own-${where}`}>
        <h2 className="system-sec" id={`sys-own-${where}`}>{t(lang, "accounts.own")}</h2>
        {v.own.length ? (
          <>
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
          </>
        ) : <p className="system-quiet">{t(lang, "accounts.ownNone")}</p>}
      </section>}
    </div>
  );
}
