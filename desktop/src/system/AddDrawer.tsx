// System › Sources and Accounts: "Add a source", "Add an account". The drawer lists the connections of the kind this
// machine does not use yet, as the document says them (`connections`, status available or soon), each with the one
// action that exists for it: a connector chart's "Connect" opens the drawer that adds it (`#charts/<chart>/add`), a
// todo's its step (`#setup/<chart>/<step>`), a provider of an account "Use for …" opens the change of that default
// (ChangeDrawer); one to come says "Soon". Nothing is run from here.
import { connectionGroups, providerKind, type CatalogChart, type SystemDocument } from "@altasystem/ui-core";
import { textIn, type Lang } from "../i18n/strings";
import { actionHash } from "./ConnectionsPage";
import { Drawer } from "./Drawer";
import { t, type Key } from "./strings-accounts";

const DEFAULT_KINDS = new Set(["mind", "browser", "embeddings", "database", "speech", "transcription"]);

export function AddDrawer({ kind, lang, doc, catalog, onClose, use }: {
  kind: "source" | "account"; lang: Lang; doc: SystemDocument | null; catalog: CatalogChart[]; onClose(): void; use(kind: string, provider: string): void;
}) {
  const rows = connectionGroups({ doc, catalog }, kind).find(g => g.group === "available")?.rows ?? [];
  const title = t(lang, `add.title.${kind}` as Key);
  return (
    <Drawer name="add" label={title} crumb={t(lang, `add.crumb.${kind}` as Key)} title={title} lead={t(lang, `add.lead.${kind}` as Key)} onClose={onClose}
      foot={<button type="button" className="system-link" onClick={onClose}>{t(lang, "change.close")}</button>}>
      {rows.length ? (
        <ul className="sys-add-list">
          {rows.map(r => {
            const provider = r.id.startsWith("provider/") ? r.id.slice("provider/".length) : undefined;
            const pk = provider ? providerKind(provider) : undefined;
            const to = r.action ? actionHash(r.action) : undefined;
            let act: React.ReactNode = null;
            if (r.status === "soon") act = <span className="sys-tag">{t(lang, "add.soon")}</span>;
            else if (to) act = <a className="system-button" href={to} data-act="connect">{t(lang, "add.connect")}</a>;
            else if (provider && pk && DEFAULT_KINDS.has(pk)) {
              act = <button type="button" className="system-button" data-act="use" onClick={() => use(pk, provider)}>{t(lang, "add.use", { kind: t(lang, `kind.${pk}` as Key).toLowerCase() })}</button>;
            }
            return (
              <li key={r.id} data-id={r.id} data-status={r.status}>
                <span className="sys-add-words">
                  <b>{textIn(r.title, lang)}</b>
                  {r.detail && <small>{textIn(r.detail, lang)}</small>}
                </span>
                {act}
              </li>
            );
          })}
        </ul>
      ) : <p className="system-quiet">{t(lang, "add.empty")}</p>}
    </Drawer>
  );
}
