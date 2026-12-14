// The tab Decisions of a space: what waits for the owner in this space, and one decision open.
//
// Routes served: `#spaces/<space>/decisions` and `#spaces/<space>/decisions/<decision id, URI-encoded>`
//   (SpacesRoute { view: "space", tab: "decisions", decision? }).
// Props (props.ts SpaceProps, and): decision (the id of the decision open, decoded), undefined for the list.
//   source.decisions(space.id) reads the queue of the space (GET /api/decisions?space=); space.waiting is its count.
// Words: strings-decisions.ts. The list and the decision open are decisions-view.tsx, shared with DecisionsPage.tsx.
import { useMemo } from "react";
import { spacesHash } from "../chrome/pages";
import type { SpaceProps } from "./props";
import { DecisionsView, decisionsSourceFor } from "./decisions-view";

export function DecisionsTab({ lang, source, space, system, example, refresh, decision }: SpaceProps & { decision?: string }) {
  const decisions = useMemo(() => decisionsSourceFor(source), [source]);
  const titles = useMemo(() => system.spaces.map(s => ({ id: s.id, title: s.title })), [system]);
  return (
    <section className="space-decisions" aria-label={space.title}>
      <DecisionsView lang={lang} spaces={source} decisions={decisions} space={{ id: space.id, title: space.title }} titles={titles}
        open={decision} example={example} changed={refresh}
        hrefOf={id => spacesHash({ view: "space", space: space.id, tab: "decisions", ...(id !== undefined ? { decision: id } : {}) })} />
    </section>
  );
}
