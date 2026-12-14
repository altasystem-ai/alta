// Adding a chart to a space: the charts that can go in it (its catalog, `GET /api/charts?space=`), then one chart's
// questions, its agreement and its install in that space.
//
// Routes served: `#spaces/<space>/add` and `#spaces/<space>/add/<chart id>` (SpacesRoute { view: "add", chart? }).
// Props (props.ts AddChartProps): SpaceProps, and session (Session: the client and token, as ChartsPage uses them),
//   chart (the chart picked), undefined for the list.
// Words: strings-add.ts. It may use frame.tsx (Frame, Back) to look like the other pages of spaces.
import { spacesHash } from "../chrome/pages";
import { Frame } from "./frame";
import type { AddChartProps } from "./props";
import { t } from "./strings-add";

export function AddChart({ lang, space, chart }: AddChartProps) {
  return (
    <Frame id="space-add">
      <p className="eyebrow"><a className="spaces-back" href={spacesHash({ view: "space", space: space.id, tab: "team" })}>{space.title}</a></p>
      <h1>{t(lang, "title")}</h1>
      <p className="lead" data-stub="add" data-chart={chart}>{t(lang, "placeholder")}</p>
    </Frame>
  );
}
