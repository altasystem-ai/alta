// Settings › Sources and Accounts: "Add a source", "Add an account". The drawer lists the connections of the kind this
// machine does not use yet, as the document says them (`connections`, status available or soon), each with the one
// action that exists for it, the accounts under what each one does (Thinking, Voice, ...): a connector chart's "Connect" opens the drawer that adds it (`#charts/<chart>/add`), a
// todo's its step (`#setup/<chart>/<step>`), a provider of an account "Use" opens the change of that default
// (ChangeDrawer); one to come says "Soon". Nothing is run from here.
import { connectionGroups, providerKind, type CatalogChart, type SystemDocument } from "@altasystem/ui-core";
import { textIn, type Lang } from "../i18n/strings";
import { actionHash } from "./ConnectionsPage";
import { Drawer } from "./Drawer";
import { t, type Key } from "./strings-accounts";

const DEFAULT_KINDS: string[] = ["mind", "embeddings", "rerank", "database", "speech", "transcription", "browser"];

export function AddDrawer({ kind, lang, doc, catalog, onClose, use }: {
  kind: "source" | "account"; lang: Lang; doc: SystemDocument | null; catalog: CatalogChart[]; onClose(): void; use(kind: string, provider: string): void;
}) {
  const rows = connectionGroups({ doc, catalog }, kind).find(g => g.group === "available")?.rows ?? [];
  // The accounts are sorted by what each one does (the kind of its provider); what has none comes last.
  const sorted = rows.map(r => {
    const provider = r.id.startsWith("provider/") ? r.id.slice("provider/".length) : undefined;
    const k = provider ? providerKind(provider) : undefined;
    return { r, provider, pk: k && DEFAULT_KINDS.includes(k) ? k : undefined };
  });
  const groups = kind === "account"
    ? [...DEFAULT_KINDS, ""].map(k => ({ kind: k, rows: sorted.filter(x => (x.pk ?? "") === k) })).filter(g => g.rows.length)
    : [{ kind: "", rows: sorted }];
  const title = t(lang, `add.title.${kind}` as Key);
  return (
    <Drawer name="add" label={title} crumb={t(lang, `add.crumb.${kind}` as Key)} title={title} lead={t(lang, `add.lead.${kind}` as Key)} onClose={onClose}
      foot={<button type="button" className="system-link" onClick={onClose}>{t(lang, "change.close")}</button>}>
      {rows.length ? groups.map(g => (
        <section key={g.kind} data-group={g.kind || "other"}>
          {groups.length > 1 && <h3 className="sys-add-group">{g.kind ? t(lang, `kind.${g.kind}` as Key) : t(lang, "add.other")}</h3>}
          <ul className="sys-add-list">
            {g.rows.map(({ r, provider, pk }) => {
              const to = r.action ? actionHash(r.action) : undefined;
              const name = textIn(r.title, lang);
              let act: React.ReactNode = null;
              if (r.status === "soon") act = <span className="sys-tag">{t(lang, "add.soon")}</span>;
              else if (to) act = <a className="system-button" href={to} data-act="connect" aria-label={`${t(lang, "add.connect")}: ${name}`}>{t(lang, "add.connect")}</a>;
              else if (provider && pk) {
                act = (
                  <button type="button" className="system-button" data-act="use" onClick={() => use(pk, provider)}
                    aria-label={t(lang, "add.useLabel", { name, kind: t(lang, `kind.${pk}` as Key).toLowerCase() })}>{t(lang, "add.use")}</button>
                );
              }
              const detail = r.detail ? textIn(r.detail, lang) : "";
              return (
                <li key={r.id} data-id={r.id} data-status={r.status}>
                  <span className="sys-add-words">
                    <b>{name}</b>
                    {detail && <small title={detail}>{detail}</small>}
                  </span>
                  {act}
                </li>
              );
            })}
          </ul>
        </section>
      )
      ) : <p className="system-quiet">{t(lang, "add.empty")}</p>}
    </Drawer>
  );
}
