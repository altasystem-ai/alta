// The tabs of Memory: its views (`#memory…`), as many as what the workspace keeps allows, and the documents of the
// workspace (`#spaces/<space>/knowledge`). The page Memory shows them in its own head, the documents in the head of
// the part (chrome/PartHead.tsx).
import { useEffect, useMemo, useState } from "react";
import type { MemoryView } from "@altasystem/ui-core";
import { memoryHash, spacesHash, type MemoryTab } from "../chrome/pages";
import type { Lang } from "../i18n/strings";
import type { Session } from "../journey/session";
import { memorySourceOf } from "./source";
import { t } from "./strings";

/** The views a memory has: the graph and the voice always, the others once there is something to show in them. */
export const memoryTabs = (view: MemoryView | undefined): MemoryTab[] => [
  ...(view?.state === "ready" ? ["graph", "timeline", "pages"] as const : ["graph"] as const), ...(view && view.state !== "none" ? ["questions", "sources"] as const : []), "voice",
];

/** The links themselves, inside a head. `on`: the view shown, or the documents (`true`: one of them is open). */
export function MemoryTabs({ lang, space, tabs, on, asked = 0 }: { lang: Lang; space: string; tabs: MemoryTab[]; on: MemoryTab | "documents" | "document"; asked?: number }) {
  const link = (x: MemoryTab) => <a key={x} href={memoryHash({ tab: x })} aria-current={x === on ? "page" : undefined}>{t(lang, `tab.${x}`)}{x === "questions" && asked > 0 && <b>{asked}</b>}</a>;
  const i = tabs.indexOf("voice");
  return (
    <>
      {tabs.slice(0, i).map(link)}
      <a href={spacesHash({ view: "space", space, tab: "knowledge" })} aria-current={on === "documents" ? "page" : on === "document" ? "true" : undefined}>{t(lang, "tab.documents")}</a>
      {tabs.slice(i).map(link)}
    </>
  );
}

/** The same tabs beside the documents: what the memory holds is read once, for the views it has. */
export function DocumentsTabs({ session, lang, space, open }: { session: Session; lang: Lang; space: string; /** One document is open. */ open: boolean }) {
  const source = useMemo(() => memorySourceOf(session, lang), [session, lang]);
  const [view, setView] = useState<MemoryView>();
  useEffect(() => {
    let gone = false;
    source.index(space).then(v => { if (!gone) setView(v); }, () => {});
    return () => { gone = true; };
  }, [source, space]);
  return <MemoryTabs lang={lang} space={space} tabs={memoryTabs(view)} on={open ? "document" : "documents"} />;
}
