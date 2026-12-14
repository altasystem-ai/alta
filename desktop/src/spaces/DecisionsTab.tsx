// The tab Decisions of a space: what waits for the owner in this space, and one decision open.
//
// Routes served: `#spaces/<space>/decisions` and `#spaces/<space>/decisions/<decision id, URI-encoded>`
//   (SpacesRoute { view: "space", tab: "decisions", decision? }).
// Props (props.ts SpaceProps, and): decision (the id of the decision open, decoded), undefined for the list.
//   source.decisions(space.id) reads the queue of the space (GET /api/decisions?space=); space.waiting is its count.
// Words: strings-decisions.ts.
import type { SpaceProps } from "./props";
import { t } from "./strings-decisions";

export function DecisionsTab({ lang, decision }: SpaceProps & { decision?: string }) {
  return <p className="lead" data-stub="decisions" data-decision={decision}>{t(lang, "placeholder")}</p>;
}
