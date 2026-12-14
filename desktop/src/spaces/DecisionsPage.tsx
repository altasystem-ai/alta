// Every decision that waits, all spaces together (where the left bar's count leads), and one decision open.
//
// Routes served: `#decisions` and `#decisions/<decision id, URI-encoded>` (chrome/pages.ts DecisionsRoute).
// Props: lang, source (SpacesSource: decisions() is the whole queue, GET /api/decisions; system() the machine's
//   document, for the spaces' titles), route (DecisionsRoute { decision? }, decoded), example (demo, read only),
//   go(hash) (build hashes with decisionsHash / spacesHash of chrome/pages.ts).
// Words: strings-decisions.ts. It may use frame.tsx (Frame) to look like the other pages of spaces.
import type { SpacesSource } from "@altasystem/ui-core";
import type { DecisionsRoute } from "../chrome/pages";
import type { Lang } from "../i18n/strings";
import { Frame } from "./frame";
import { t } from "./strings-decisions";

export interface DecisionsPageProps { lang: Lang; source: SpacesSource; route: DecisionsRoute; example: boolean; go(hash: string): void }

export function DecisionsPage({ lang, route }: DecisionsPageProps) {
  return (
    <Frame id="decisions">
      <h1>{t(lang, "title")}</h1>
      <p className="lead" data-stub="decisions-page" data-decision={route.decision}>{t(lang, "placeholder")}</p>
    </Frame>
  );
}
