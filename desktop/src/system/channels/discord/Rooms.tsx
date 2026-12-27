// Discord's channels, one per agent: the plan of `channel.rooms`, asked again every few seconds while a person is in
// Discord (nothing runs meanwhile, so nothing else of the app is held up), then its run. The plan says what is missing:
// the bot on a server (`waits`), which server (`choices`), who is paired (`pairs`), or the channels themselves.
// Pressing "Add the bot" or picking a server is the agreement to make the channels: the line above both says so, and
// the run follows by itself. Opened any other way, a button asks first.
import { useCallback, useEffect, useRef, useState } from "react";
import type { AltaClient, Plan } from "@altasystem/ui-core";
import { textIn, type Lang } from "../../../i18n/strings";
import { ConnectCard, PAIR, type ConnectInput } from "../ConnectCard";
import { t } from "./words";

const ROOMS = "channel.rooms";
const EVERY_MS = 3000;
const CODE: readonly ConnectInput[] = [{ id: "code", kind: "text", label: { en: "The pairing code", fr: "Le code d'appairage" } }];
const pause = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

type At = { is: "reading" } | { is: "plan"; plan: Plan } | { is: "making" } | { is: "ok"; card: Plan["card"] } | { is: "error"; error: string };

/** `onReady`: every agent has its channel. `onMade`: a run just made some. */
export function Rooms({ client, lang, onReady, onMade }: { client: AltaClient; lang: Lang; onReady?: () => void; onMade?: () => void }) {
  const [at, setAt] = useState<At>({ is: "reading" });
  const [server, setServer] = useState<string>();
  const [round, setRound] = useState(0);
  const agreed = useRef(false);
  const ready = useRef(onReady);
  ready.current = onReady;
  const made = useRef(onMade);
  made.current = onMade;
  const again = useCallback(() => setRound(n => n + 1), []);

  useEffect(() => {
    let gone = false;
    const make = async (plan: Plan) => {
      setAt({ is: "making" });
      let run = await client.agree(plan.planId, { executor: ROOMS });
      while (!gone && run.state === "running") { await pause(1000); run = await client.run(run.id); }
      if (gone) return;
      if (run.state !== "ok") { agreed.current = false; setAt({ is: "error", error: run.result?.error ?? run.state }); return; }
      // What the page then says is the machine's: the plan read again says it is all there.
      agreed.current = false;
      made.current?.();
      again();
    };
    void (async () => {
      while (!gone) {
        try {
          const plan = await client.plan({ executor: ROOMS, args: { channel: "discord", lang, ...(server ? { server } : {}) } });
          if (gone) return;
          if (plan.card.already) { setAt({ is: "ok", card: plan.card }); ready.current?.(); return; }
          if (!plan.card.blocked && agreed.current) { await make(plan); return; }
          setAt({ is: "plan", plan });
          // Only a person moves the rest: a server to pick, a code to type, the button to press.
          if (!plan.card.waits && (plan.card.choices || plan.card.pairs || !plan.card.blocked)) return;
        } catch (e) {
          if (gone) return;
          agreed.current = false;
          setAt({ is: "error", error: (e as Error).message });
          return;
        }
        await pause(EVERY_MS);
      }
    })();
    return () => { gone = true; };
  }, [client, lang, server, round, again]);

  const line = (words: string, part: string) => <p className="spaces-hint" role="status" data-part={part}>{words}</p>;
  if (at.is === "reading") return line(t(lang, "wait"), "reading");
  if (at.is === "making") return line(t(lang, "rooms.making"), "making");
  if (at.is === "ok") return (
    <>
      <p className="notice" role="status" data-part="rooms-ok">{t(lang, "rooms.ok")}</p>
      {at.card.notice && <p className="spaces-hint" data-part="notice">{textIn(at.card.notice, lang)}</p>}
      {at.card.on?.url && <p><a className="link" href={at.card.on.url} target="_blank" rel="noreferrer">{t(lang, "rooms.open")}</a></p>}
    </>
  );
  if (at.is === "error") return (
    <>
      <p className="notice" role="alert" data-part="rooms-error">{t(lang, "failed", { error: at.error })}</p>
      <p><button type="button" className="setup-button" onClick={() => { setAt({ is: "reading" }); again(); }}>{t(lang, "retry")}</button></p>
    </>
  );
  const { card } = at.plan;
  if (card.waits) return (
    <>
      <p>{t(lang, "add.more")}</p>
      <p><a className="setup-button" data-act="add-bot" href={card.waits.url} target="_blank" rel="noreferrer" onClick={() => { agreed.current = true; }}>{t(lang, "add.button")}</a></p>
      {line(t(lang, "add.waiting"), "waiting")}
      <p className="spaces-hint">{t(lang, "add.none")}</p>
    </>
  );
  if (card.choices) return (
    <>
      <p>{t(lang, "add.which")}</p>
      <p className="discord-servers">{card.choices.options.map(o => (
        <button key={o.value} type="button" className="setup-button" data-server={o.value} onClick={() => { agreed.current = true; setServer(o.value); }}>{o.label}</button>
      ))}</p>
    </>
  );
  if (card.pairs) return (
    <>
      <p>{t(lang, "pair")}</p>
      <ConnectCard client={client} lang={lang} executor={PAIR} args={{ channel: "discord" }} inputs={CODE} onReady={r => { if (r) again(); }} />
    </>
  );
  if (card.blocked) return line(textIn(card.blocked, lang), "blocked");
  const items = (card.items ?? []).map(i => textIn(i.name, lang)).join(", ");
  const name = card.on?.name ?? "Discord";
  return (
    <>
      {items && <p className="spaces-hint" data-part="missing">{t(lang, "rooms.missing", { name, list: items })}</p>}
      <p><button type="button" className="setup-button" data-act="make-rooms" onClick={() => { agreed.current = true; setAt({ is: "making" }); again(); }}>{t(lang, "rooms.make", { name })}</button></p>
    </>
  );
}
