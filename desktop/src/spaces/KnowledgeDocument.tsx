// One document of a space's knowledge, open: its header, its status, its text.
//
// Routes served: `#spaces/<space>/knowledge/<document id>` (SpacesRoute { view: "space", tab: "knowledge", doc }).
// Props (props.ts SpaceProps, and): doc (the document's id, decoded).
//   source.document(space.id, doc) reads it (GET /api/spaces/<space>/documents/<id>).
// Words: strings-knowledge.ts.
import type { SpaceProps } from "./props";
import { t } from "./strings-knowledge";

export function KnowledgeDocument({ lang, doc }: SpaceProps & { doc: string }) {
  return <p className="lead" data-stub="knowledge-document" data-doc={doc}>{t(lang, "placeholder")}</p>;
}
