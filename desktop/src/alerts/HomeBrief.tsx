// Home's group of what waits for the next brief: the first of them, and the way to all. Nothing waits: nothing shows.
import { systemHash } from "../chrome/pages";
import type { Lang } from "../i18n/strings";
import { useAlerts, type AlertsSource } from "./source";
import { t } from "./strings";
import { clock, whenOf } from "./words";

/** How many Home lists. */
const ROWS = 3;

export function HomeBrief({ lang, source, seeAll }: { lang: Lang; source: AlertsSource; seeAll: string }) {
  const { view } = useAlerts(source, lang);
  const items = view?.messages.filter(m => m.alert === "brief" && !m.briefed) ?? [], href = systemHash({ view: "notifications", tail: ["messages"] });
  if (!view || !items.length) return null;
  const first = [...items].sort((a, b) => Number(b.why === "unsure") - Number(a.why === "unsure"));
  return (
    <section className="home-group" data-part="brief" aria-labelledby="home-brief">
      <div className="home-group-head">
        <h2 className="sessions-group-title" id="home-brief">{view.nextBrief ? t(lang, "home", { when: whenOf(view.nextBrief, view, lang) }) : t(lang, "group.nextNone")}<span> {items.length}</span></h2>
        <a className="home-all" href={href}>{seeAll} <span aria-hidden="true">→</span></a>
      </div>
      <ul className="home-rows">{first.slice(0, ROWS).map(m => (
        <li key={m.id}><a className="home-row" href={href}>
          <span className="home-row-words"><span className="home-row-title">{m.title}</span><span className="home-row-facts">{m.who} · {t(lang, m.why === "unsure" ? "home.doubt" : m.why === "handled" ? "home.handled" : m.why === "taken" ? "home.taken" : "home.quiet")}</span></span>
          <span className="home-row-when">{clock(m.at, view.tz, lang)}</span>
        </a></li>
      ))}</ul>
    </section>
  );
}
