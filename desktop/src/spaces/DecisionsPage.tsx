// Every decision that waits, all spaces together (where the left bar's count leads), and one decision open.
//
// Routes served: `#decisions` and `#decisions/<decision id, URI-encoded>` (chrome/pages.ts DecisionsRoute).
// Props: lang, source (SpacesSource: decisions() is the whole queue, GET /api/decisions; system() the machine's
//   document, for the spaces' titles), route (DecisionsRoute { decision? }, decoded), example (demo, read only),
//   go(hash) (build hashes with decisionsHash / spacesHash of chrome/pages.ts).
// Words: strings-decisions.ts. The list and the decision open are decisions-view.tsx, shared with DecisionsTab.tsx:
// here grouped by space, in the document's order, the machine's own items last.
import { useEffect, useMemo, useState } from "react";
import { titledSpaces, type SpacesSource } from "@altasystem/ui-core";
import { decisionsHash, type DecisionsRoute } from "../chrome/pages";
import type { Lang } from "../i18n/strings";
import { Frame } from "./frame";
import { t } from "./strings-decisions";
import { DecisionsView, decisionsSourceFor } from "./decisions-view";

export interface DecisionsPageProps { lang: Lang; source: SpacesSource; route: DecisionsRoute; example: boolean; go(hash: string): void }

export function DecisionsPage({ lang, source, route, example }: DecisionsPageProps) {
  const decisions = useMemo(() => decisionsSourceFor(source), [source]);
  const [spaces, setSpaces] = useState<{ id: string; title: string }[]>([]);
  useEffect(() => {
    let gone = false;
    // The spaces' titles come from the machine's document; without it, the ids stand in for them.
    source.system().then(d => { if (!gone) setSpaces(d.spaces.map(s => ({ id: s.id, title: s.title }))); }, () => {});
    return () => { gone = true; };
  }, [source]);
  const titles = useMemo(() => titledSpaces(spaces, lang), [spaces, lang]);
  return (
    <Frame id="decisions">
      <p className="eyebrow">{t(lang, "title")}</p>
      <h1>{t(lang, "title")}</h1>
      <p className="lead">{t(lang, "lead")}</p>
      <DecisionsView lang={lang} spaces={source} decisions={decisions} titles={titles} open={route.decision} example={example}
        hrefOf={id => decisionsHash(id !== undefined ? { decision: id } : {})} />
    </Frame>
  );
}
