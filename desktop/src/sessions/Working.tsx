// The turn that runs, said at the end of the conversation from the moment the owner's words went: the agent prepares its
// answer, or works once something of it came, with the time spent. A runtime may stay silent for long before its first
// word (it loads the agent's files, tools and memory): a first turn that lasts says so. Shown while the server says the
// session runs; what waits for an answer has its own card. A new session says it too while the runtime opens it, before
// there is a page to show (Starting): the same words, and the time goes on from there to the session's page.
import { useEffect, useState } from "react";
import { turnWait, type SessionItem } from "@altasystem/ui-core";
import type { Lang } from "../i18n/strings";
import { t } from "./strings";

/** After how many silent seconds a first turn says why it lasts. */
export const FIRST_LONG_S = 6;

export function spentWords(s: number, lang: Lang): string {
  const m = Math.floor(s / 60), h = Math.floor(m / 60), two = (n: number) => String(n).padStart(2, "0");
  if (s < 60) return t(lang, "work.seconds", { s });
  if (m < 60) return t(lang, "work.minutes", { m, s: two(s % 60) });
  return h < 24 ? t(lang, "work.hours", { h, m: two(m % 60) }) : t(lang, "work.days", { d: Math.floor(h / 24), h: h % 24 });
}

export function Working({ lang, items, name }: { lang: Lang; items: readonly SessionItem[]; name: string }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, []);
  const w = turnWait(items);
  const spent = w.since === undefined ? undefined : Math.max(0, Math.floor((now - Date.parse(w.since)) / 1000));
  return (
    <div className="session-working" data-part="working" data-silent={w.silent}>
      <p>
        <span className="session-working-mark" aria-hidden="true" />
        <span>{t(lang, w.silent ? "work.prepares" : "work.works", { name })}</span>
        {spent !== undefined && <span className="session-working-time" aria-hidden="true">{spentWords(spent, lang)}</span>}
      </p>
      {w.first && w.silent && spent !== undefined && spent >= FIRST_LONG_S && <p className="session-working-why">{t(lang, "work.first")}</p>}
    </div>
  );
}

/** The first turn of a session being opened: `at`, when the owner's words went. */
export function Starting({ lang, name, at }: { lang: Lang; name: string; at: string }) {
  return <div className="session-starting" role="status"><Working lang={lang} name={name} items={[{ kind: "owner", id: "new", at, text: "" }]} /></div>;
}
