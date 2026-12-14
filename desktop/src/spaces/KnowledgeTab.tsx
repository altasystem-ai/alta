// The tab Knowledge of a space: its profile (each block, its state, its text) and its documents.
//
// Routes served: `#spaces/<space>/knowledge` (chrome/pages.ts SpacesRoute { view: "space", tab: "knowledge" }).
// A document open (`…/knowledge/<document id>`) is KnowledgeDocument.tsx.
// Props (props.ts SpaceProps): lang, source (SpacesSource: profile(space), documents(space, q), document(space, id)),
//   space (SpaceRow: id, title, instances, waiting, knowledge), system (SystemDocument), example (demo, read only),
//   go(hash) (build hashes with spacesHash), refresh() (read the document and the queue again).
// Words: strings-knowledge.ts.
import type { SpaceProps } from "./props";
import { t } from "./strings-knowledge";

export function KnowledgeTab({ lang }: SpaceProps) {
  return <p className="lead" data-stub="knowledge">{t(lang, "placeholder")}</p>;
}
