// How the documents of a space are searched, on the tab Knowledge (alta-knowledge-0.1 §4, §9): by words, or by words and
// by meaning, as the machine's document says (`knowledge.search`, `knowledge.meaning`: its provider, the documents still
// to index); the page computes none of it. Turning the search by meaning on or off is the executor knowledge.meaning,
// through the run engine as every action is: POST /api/runs/plan { executor: "knowledge.meaning", args: { space, state,
// provider? } } gives the card the server writes (blocked while the database or the provider is not ready; a cloud
// provider's notice that the texts go online), the owner's click on it is the agreement (POST /api/runs/run), then the
// run is followed (GET /api/runs/<id>) and the machine's document read again. The server must be started with
// --allow-install; otherwise its refusal is shown. In the example, the gestures are disabled.
// Words: strings-knowledge.ts.
import { useEffect, useState, type FormEvent } from "react";
import { textOf, type AltaClient, type Plan, type RunView } from "@altasystem/ui-core";
import type { SpaceProps } from "./props";
import { Refused, useSend } from "./SpacesPage";
import { t, type Key } from "./strings-knowledge";

const PROVIDERS = ["ollama", "openai", "voyage"] as const;
type Provider = (typeof PROVIDERS)[number];
const POLL_MS = 1500;

export function KnowledgeMeaning({ lang, space, example, client, refresh }: Pick<SpaceProps, "lang" | "space" | "example" | "refresh"> & { client?: AltaClient }) {
  const k = space.knowledge;
  const on = k?.search === "meaning" && k.meaning;
  const [open, setOpen] = useState(false);
  const [provider, setProvider] = useState<Provider>("ollama");
  const [plan, setPlan] = useState<Plan>();
  const [run, setRun] = useState<RunView>();
  const [done, setDone] = useState<string>();
  const { busy, refused, send } = useSend();
  const said = (x: unknown) => (x === undefined || x === null ? "" : textOf(x as never, lang));

  // The run followed until it ends; then the machine's document is read again (it says the new state).
  useEffect(() => {
    if (!run || !client) return;
    if (run.state !== "running") {
      if (run.state === "ok") { setDone(t(lang, on ? "meaning.doneOff" : "meaning.doneOn")); setOpen(false); setPlan(undefined); setRun(undefined); refresh(); }
      return;
    }
    let gone = false;
    const timer = setTimeout(() => { client.run(run.id).then(v => { if (!gone) setRun(v); }, () => {}); }, POLL_MS);
    return () => { gone = true; clearTimeout(timer); };
  }, [client, run, lang, on, refresh]);

  const prepare = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!client) return;
    const args = on ? { space: space.id, state: "off" } : { space: space.id, state: "on", provider };
    const p = await send(() => client.plan({ executor: "knowledge.meaning", args }));
    if (p) setPlan(p);
  };
  const agree = async () => {
    if (!plan || !client) return;
    const v = await send(() => client.agree(plan.planId, { executor: "knowledge.meaning" }));
    if (v) setRun(v);
  };
  const close = () => { setOpen(false); setPlan(undefined); setRun(undefined); };
  const card = plan?.card;
  const failed = run && run.state !== "running" && run.state !== "ok" ? run : undefined;
  const result = failed?.result as { message?: unknown; error?: string } | undefined;

  return (
    <div className="kn-meaning" data-part="meaning" data-search={on ? "meaning" : "words"}>
      <p className="kn-muted kn-small">
        <span data-part="search-mode">{on ? t(lang, "meaning.on", { provider: t(lang, `meaning.name.${on.provider}` as Key) }) : t(lang, "meaning.words")}</span>
        {on && on.pending > 0 && <> <span data-part="meaning-pending">{t(lang, "meaning.pending", { n: on.pending })}</span></>}
        {!open && (
          <> <button type="button" className="link kn-link-button" data-part="meaning-toggle" disabled={example || !client} onClick={() => { setDone(undefined); setOpen(true); if (on) void prepare(); }}>
            {t(lang, on ? "meaning.turnOff" : "meaning.turnOn")}
          </button></>
        )}
      </p>
      {done && <p className="notice spaces-done" role="status" data-part="meaning-done">{done}</p>}
      {open && (
        <section className="kn-panel" aria-label={t(lang, "meaning.title")} data-part="meaning-panel">
          <h3 className="kn-meaning-title">{t(lang, "meaning.title")}</h3>
          {!plan && <p className="kn-muted">{t(lang, on ? "meaning.offLead" : "meaning.lead")}</p>}
          {!on && !plan && (
            <form onSubmit={prepare}>
              <fieldset className="spaces-field spaces-choice">
                <legend className="spaces-label">{t(lang, "meaning.provider")}</legend>
                {PROVIDERS.map(x => (
                  <label key={x}>
                    <input type="radio" name="provider" value={x} checked={provider === x} onChange={() => setProvider(x)} />
                    <span>{t(lang, `meaning.provider.${x}` as Key)}</span>
                  </label>
                ))}
              </fieldset>
              <Refused lang={lang} e={refused} />
              <div className="spaces-form-acts">
                <button type="submit" className="spaces-button spaces-primary" disabled={busy}>{busy ? t(lang, "meaning.reading") : t(lang, "meaning.prepare")}</button>
                <button type="button" className="spaces-button" onClick={close}>{t(lang, "act.cancel")}</button>
              </div>
            </form>
          )}
          {on && !plan && <Refused lang={lang} e={refused} />}
          {plan && card && !run && (
            <div className="spaces-plan" data-part="meaning-plan">
              <p><strong>{said(card.title)}</strong></p>
              <p>{said(card.body)}</p>
              {card.notice && <p className="notice" role="note" data-part="meaning-notice">{said(card.notice)}</p>}
              {card.already && <p className="kn-muted" data-part="meaning-already">{said(card.already)}</p>}
              {card.blocked && <p className="spaces-refused" role="alert" data-part="meaning-blocked">{said(card.blocked)}</p>}
              <Refused lang={lang} e={refused} />
              <div className="spaces-form-acts">
                <button type="button" className="spaces-button spaces-primary" data-part="meaning-agree" onClick={agree} disabled={busy || !!card.blocked}>{said(card.cta) || t(lang, "meaning.agree")}</button>
                <button type="button" className="spaces-button" onClick={close}>{t(lang, "act.cancel")}</button>
              </div>
            </div>
          )}
          {run && run.state === "running" && <p role="status" aria-busy="true">{t(lang, "meaning.going")}</p>}
          {failed && <p className="spaces-refused" role="alert" data-part="meaning-failed">{t(lang, "meaning.failed", { error: said(result?.message) || result?.error || failed.state })}</p>}
        </section>
      )}
    </div>
  );
}

