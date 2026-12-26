// Settings › Accounts, Machine and Channels: changing the default provider of a kind (RFC 0031 §6, RFC 0040 §2,
// alta.system/1 §3d). The drawer
// reads the server's plan (POST /api/system/binding/plan): the choices this machine can take (those it cannot greyed,
// with why; the current one marked), then what changes for the agents that follow the default, what leaves the machine,
// and what stays. One agreement (POST /api/system/binding, with the revisions the plan was read for); a provider not
// connected yet is connected next. Its steps are then played here, one after the other (ChangeSteps): a change is in
// effect when the drawer says so. A channel has its own page for that (`client` left out): its step opens in the setup.
// Nothing is decided here: every line is a word of the plan.
import { useCallback, useEffect, useRef, useState } from "react";
import {
  kindProviders, planRevisions, providerTitle, tierWords, type AltaClient, type AltaError, type BindingPlan, type BindingResult, type CatalogChart,
  type SystemDocument, type SystemSource,
} from "@altasystem/ui-core";
import { setupHash } from "../chrome/pages";
import { textIn, type Lang } from "../i18n/strings";
import { ChangeSteps, playable } from "./ChangeSteps";
import { Drawer } from "./Drawer";
import { t, type Key } from "./strings-accounts";
import { inSentence, listIn, nameOf } from "./accounts-words";

type NeedKind = BindingPlan["kind"];

type State =
  | { at: "reading" }
  | { at: "plan"; plan: BindingPlan; note?: string }
  | { at: "agreeing"; plan: BindingPlan }
  | { at: "done"; plan: BindingPlan; result: BindingResult }
  | { at: "error"; error: string };

export function ChangeDrawer({ kind, to, where = "accounts", lang, client, source, doc, catalog, onClose, onDone }: {
  kind: NeedKind; to?: string; where?: "accounts" | "machine" | "channels"; lang: Lang; client?: AltaClient; source: SystemSource; doc: SystemDocument | null; catalog: CatalogChart[]; onClose(): void; onDone(): void;
}) {
  const [state, setState] = useState<State>({ at: "reading" });
  const [pick, setPick] = useState<string | undefined>(to);
  const current = doc?.defaults?.find(d => d.kind === kind);
  // The default when the drawer opened: the document read again after the agreement does not read the plan again.
  const first = useRef(current?.provider);
  const name = (ref: string) => nameOf(ref, doc, catalog, lang);
  const title = (id: string | undefined) => textIn(providerTitle(id), lang) || id || "";
  const said = (id: string | undefined) => inSentence(title(id));

  const read = useCallback(async (provider: string | undefined, note?: string) => {
    if (!source.bindingPlan) { setState({ at: "error", error: "" }); return; }
    setState({ at: "reading" });
    try {
      let plan = await source.bindingPlan(kind, provider ?? first.current ?? kindProviders(kind)[0]);
      // None asked: the first choice this machine can take other than the current one (connected first).
      if (!provider) {
        const open = plan.choices.filter(c => !c.current && !c.refused);
        const first = open.find(c => c.connected) ?? open[0];
        if (first && first.provider !== plan.provider) plan = await source.bindingPlan(kind, first.provider);
      }
      setPick(plan.provider);
      setState({ at: "plan", plan, ...(note ? { note } : {}) });
    } catch (e) {
      setState({ at: "error", error: (e as Error).message });
    }
  }, [source, kind]);
  useEffect(() => { void read(to); }, [read, to]);

  const agree = async (plan: BindingPlan) => {
    if (!source.bind) return;
    setState({ at: "agreeing", plan });
    try {
      const result = await source.bind(kind, plan.provider, planRevisions(plan));
      setState({ at: "done", plan, result });
      onDone();
    } catch (e) {
      const x = e as AltaError & { status?: number; reason?: string };
      if (x.reason === "Demo") setState({ at: "plan", plan, note: t(lang, "change.demo") });
      // The capability `install` is off on this server: nothing can be changed from the page.
      else if (x.status === 403) setState({ at: "plan", plan, note: t(lang, "change.off") });
      else if (x.reason === "Stale") void read(plan.provider, t(lang, "change.stale"));
      else setState({ at: "plan", plan, note: t(lang, "change.failed", { error: x.message }) });
    }
  };

  const plan = state.at === "plan" || state.at === "agreeing" || state.at === "done" ? state.plan : undefined;
  // An agent with two needs of the kind is one agent.
  // "Connected" is the document's word (its connection is connected); a provider that asks no sign-in and is not
  // used yet has nothing to connect.
  const inUse = new Set((doc?.connections ?? []).filter(c => c.status === "connected").map(c => c.id.replace(/^provider\//, "")));
  const followers = [...new Map((current?.follow ?? []).map(f => [f.instance, f])).values()];
  const tier = tierWords(current?.tier);
  const today = !current?.provider ? t(lang, "change.todayUnset")
    : followers.length > 2 ? t(lang, "change.todayN", { provider: [title(current.provider), textIn(tier, lang)].filter(Boolean).join(", "), n: followers.length })
    : followers.length ? t(lang, "change.today", { provider: [title(current.provider), textIn(tier, lang)].filter(Boolean).join(", "), agents: listIn(lang, followers.map(f => name(f.instance))) })
    : t(lang, "change.todayNone", { provider: title(current.provider) });

  const play = state.at === "done" && client ? playable(state.plan, state.result) : [];
  let foot: React.ReactNode;
  if (state.at === "done") {
    const r = state.result;
    const [inSpace, inChart] = (r.changed[0]?.instance ?? "").split("/");
    const next = !play.length && r.signins[0] && inChart ? setupHash(inChart.split("@")[0], `signin-${r.signins[0].id}`, inSpace) : undefined;
    foot = (
      <>
        {next ? <a className="sys-primary" href={next}>{t(lang, "change.next", { provider: title(r.provider) })}</a> : <button type="button" className="sys-primary" onClick={onClose}>{t(lang, "change.close")}</button>}
        {next && <button type="button" className="system-link" onClick={onClose}>{t(lang, "change.close")}</button>}
      </>
    );
  } else {
    const off = !plan || state.at !== "plan" || !!plan.same || !!plan.refused || pick !== plan.provider;
    foot = (
      <>
        <button type="button" className="sys-primary" disabled={off} onClick={() => plan && void agree(plan)} data-act="agree">
          {t(lang, "change.agree", { provider: said(pick ?? plan?.provider) })}
        </button>
        <button type="button" className="system-link" onClick={onClose}>{t(lang, "change.close")}</button>
      </>
    );
  }

  return (
    <Drawer name="change" label={t(lang, `change.title.${kind}` as Key)} crumb={t(lang, where === "machine" ? "change.crumbMachine" : where === "channels" ? "change.crumbChannels" : "change.crumb")} title={t(lang, `change.title.${kind}` as Key)} lead={today} onClose={onClose} foot={foot}>
      {state.at === "plan" && state.note && <p className="notice sys-note" role="note">{state.note}</p>}
      {state.at === "error" && <p className="system-error" role="alert">{t(lang, "change.failed", { error: state.error })}</p>}
      {plan && state.at !== "done" && (
        <div className="sys-choices" role="radiogroup" aria-label={t(lang, `change.title.${kind}` as Key)}>
          {plan.choices.map(c => {
            const on = c.provider === pick;
            return (
              <label key={c.provider} className="sys-choice" data-on={on || undefined} data-refused={c.refused ? "" : undefined} data-provider={c.provider}>
                <input type="radio" name={`change-${kind}`} value={c.provider} checked={on} disabled={!!c.refused || state.at === "agreeing"}
                  onChange={() => { setPick(c.provider); void read(c.provider); }} />
                <span className="sys-choice-words">
                  <span className="sys-choice-name">{title(c.provider)}{c.current && <span className="sys-tag">{t(lang, "change.current")}</span>}</span>
                  <small data-connected={c.connected && !c.refused ? "" : undefined}>{c.refused ? textIn(c.refused, lang) : inUse.has(c.provider) ? t(lang, "change.connected") : c.connected ? t(lang, "change.nothing") : t(lang, "change.toConnect")}</small>
                </span>
              </label>
            );
          })}
        </div>
      )}
      {state.at === "reading" && <p className="system-quiet" role="status">{t(lang, "change.loading")}</p>}
      {plan && state.at !== "done" && !plan.same && <WhatChanges plan={plan} lang={lang} name={name} title={title} />}
      {state.at === "done" && <Done result={state.result} later={!play.length} lang={lang} name={name} title={title} />}
      {state.at === "done" && client && play.length > 0 && <ChangeSteps plan={state.plan} steps={play} lang={lang} client={client} source={source} onDone={onDone} />}
    </Drawer>
  );
}

/** What the agreement does, line by line, in the plan's words. */
function WhatChanges({ plan, lang, name, title }: { plan: BindingPlan; lang: Lang; name(ref: string): string; title(id?: string): string }) {
  const kind = plan.kind;
  const lines: { key: string; icon: string; head: string; sub?: string }[] = [];
  const kept = [...new Set(plan.kept.map(k => name(k.instance)))];
  // Past three names, a count: the list of an agent on its own is on the page behind.
  const keep = kept.length > 3 ? t(lang, "change.keepN", { n: kept.length }) : kept.length ? t(lang, "change.keep", { agents: listIn(lang, kept) }) : "";
  const who = [...new Set(plan.follow.map(f => name(f.instance)))];
  if (who.length) {
    const head = who.length === 1 ? t(lang, `change.follow1.${kind}` as Key, { agent: who[0], provider: inSentence(title(plan.provider)) })
      : t(lang, `change.follow.${kind}` as Key, { n: who.length, provider: inSentence(title(plan.provider)) });
    lines.push({ key: "follow", icon: "●", head, sub: [who.length > 1 && who.length <= 3 ? listIn(lang, who) : "", keep].filter(Boolean).join(" · ") });
  } else {
    lines.push({ key: "follow", icon: "○", head: t(lang, "change.followNone"), sub: [t(lang, "change.followNoneHint", { provider: inSentence(title(plan.provider)) }), keep].filter(Boolean).join(" · ") });
  }
  const was = plan.was?.[0]?.name;
  if (plan.services[0]) {
    lines.push({ key: "data", icon: "↗", head: t(lang, `change.data.${kind}` as Key, { name: plan.services[0].name }),
      sub: was ? t(lang, "change.instead", { name: was }) : plan.was ? t(lang, "change.insteadLocal") : undefined });
  } else {
    lines.push({ key: "data", icon: "⌂", head: t(lang, kind === "rerank" ? "change.localRanked" : "change.local"), sub: was ? t(lang, "change.localWas", { name: was }) : undefined });
  }
  // Indexed again, by the new provider: long, and billed when it is online.
  if (who.length && kind === "embeddings") lines.push({ key: "again", icon: "↻", head: t(lang, "change.again"), sub: plan.services[0] ? t(lang, "change.againPaid", { name: plan.services[0].name }) : t(lang, "change.againLocal") });
  if (plan.signins.length) lines.push({ key: "signin", icon: "→", head: t(lang, "change.signin", { provider: title(plan.provider) }), sub: textIn(plan.signins[0].why, lang) });
  if (plan.from && plan.from !== plan.provider) lines.push({ key: "stays", icon: "↺", head: t(lang, "change.stays", { provider: title(plan.from) }), sub: t(lang, "change.staysHint") });
  return (
    <section className="sys-changes" aria-label={t(lang, "change.what")}>
      <h3 className="sys-changes-h">{t(lang, "change.what")}</h3>
      <ul>
        {lines.map(l => (
          <li key={l.key} data-line={l.key}>
            <span className="sys-changes-icon" aria-hidden="true">{l.icon}</span>
            <span><b>{l.head}</b>{l.sub && <small>{l.sub}</small>}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** What the agreement did: the agents changed, those that were not and why, what runs next. */
function Done({ result, later, lang, name, title }: { result: BindingResult; /** Its steps are not played in the drawer. */ later: boolean; lang: Lang; name(ref: string): string; title(id?: string): string }) {
  const n = result.changed.length;
  const head = n === 1 ? t(lang, "change.done1", { agent: name(result.changed[0].instance), provider: inSentence(title(result.provider)) })
    : n ? t(lang, "change.done", { n, provider: inSentence(title(result.provider)) }) : t(lang, "change.doneNone", { provider: title(result.provider) });
  return (
    <div className="sys-done" role="status">
      <p className="sys-done-head">{head}</p>
      {result.failed.map(f => <p key={f.instance} className="system-error">{t(lang, "change.doneFailed", { agent: name(f.instance), error: f.error })}</p>)}
      {later && n > 0 && <p className="system-quiet">{t(lang, "change.doneSteps")}</p>}
    </div>
  );
}
