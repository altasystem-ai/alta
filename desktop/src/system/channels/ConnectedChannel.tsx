// What a channel's page opens on once the machine's document says its connection holds (connected and healthy), RFC
// 0039: every agent answers on it, a reply goes back where the message was written, and whether it is the machine's
// default channel (the document's `defaults`, kind `channel`), with a way to make it so. A connection that answers is
// never played again by "Manage". It reads the document; it computes nothing of the machine's state.
import type { ReactNode } from "react";
import { systemHash } from "../../chrome/pages";
import type { ConnectionPageProps } from "../connection-pages";
import { channelName, t } from "./strings";
import type { Lang } from "../../i18n/strings";

/**
 * Whether the document says the connection holds: connected, and healthy where something uses it. A channel connected
 * that no agent or chart uses yet carries no health (alta.system/1 §4): its sign-ins all pass, so it holds too.
 */
export const holdsIn = (doc: ConnectionPageProps["doc"], connection: string): boolean => {
  const c = doc.connections.find(x => x.id === connection);
  return c?.status === "connected" && (c.health ?? "healthy") === "healthy";
};

/** The machine's default channel, as the document says it (`defaults`, kind `channel`). */
export const defaultChannelIn = (doc: ConnectionPageProps["doc"]): string | undefined => doc.defaults?.find(d => d.kind === "channel")?.provider;

/** Whether this channel is the default one, and the button that makes it so when it is not. */
export function DefaultLine({ lang, doc, provider, name, onDefault }: { lang: Lang; doc: ConnectionPageProps["doc"]; provider: string; name: string; onDefault(): void }) {
  const now = defaultChannelIn(doc);
  if (now === provider) return <p className="spaces-hint" data-part="default" data-default="">{t(lang, "ch.default.is", { name })}</p>;
  return (
    <div data-part="default">
      <p className="spaces-hint">{now ? t(lang, "ch.default.other", { name, other: channelName(now, lang) }) : t(lang, "ch.default.none", { name })}</p>
      <p><button type="button" className="setup-button" data-act="make-default" onClick={onDefault}>{t(lang, "ch.default.make", { name })}</button></p>
    </div>
  );
}

export function ConnectedChannel({ lang, doc, provider, name, lead, onAdd, onDefault, children }: {
  lang: Lang; doc: ConnectionPageProps["doc"]; provider: string; name: string; lead: string; onAdd(): void;
  /** Absent: a channel with nobody paired cannot receive the automatic messages (RFC 0041), so it is not offered. */
  onDefault?: () => void;
  /** What the channel offers next (./own-steps OWN_AFTER). */
  children?: ReactNode;
}) {
  return (
    <div data-channel={provider}>
      <p className="eyebrow"><a className="link" href={systemHash({ view: "channels" })}>{t(lang, "ch.eyebrow")}</a></p>
      <h1>{name}</h1>
      <p className="lead">{lead}</p>
      {onDefault && (
        <section className="channels-panel" data-part="connected">
          <DefaultLine lang={lang} doc={doc} provider={provider} name={name} onDefault={onDefault} />
        </section>
      )}
      {children}
      <p className="channels-after"><button type="button" className="channels-back" data-act="add" onClick={onAdd}>{t(lang, "ch.on.again")}</button></p>
      <p><a className="link" href={systemHash({ view: "channels" })}>{t(lang, "ch.close")}</a></p>
    </div>
  );
}
