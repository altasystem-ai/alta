// The frame of every page of spaces: the main area, the page's width, and the way back to the list. A part written
// apart (InstancePage, AddChart, DecisionsPage) may use it to look like the others.
import type { ReactNode } from "react";
import { spacesHash } from "../chrome/pages";
import type { Lang } from "../i18n/strings";
import { t } from "./strings";

export function Frame({ id, children, wide = true }: { id: string; children: ReactNode; wide?: boolean }) {
  return <main className="main spaces" id={id}><div className={wide ? "page page-wide" : "page"}>{children}</div></main>;
}

/** The link back to the list of spaces, as the page's eyebrow. */
export function Back({ lang }: { lang: Lang }) {
  return <p className="eyebrow"><a className="spaces-back" href={spacesHash({ view: "list" })}>{t(lang, "space.back")}</a></p>;
}
