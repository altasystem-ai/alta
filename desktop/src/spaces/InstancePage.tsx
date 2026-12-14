// The page of one instance of a space: its agents, values, flows and runs, the documents it wrote (by kind), the
// decisions that wait, its threads. Built only from what the protocol gives for any chart.
//
// Routes served: `#spaces/<space>/agents/<chart id>` (SpacesRoute { view: "instance" }).
// Props (props.ts InstanceProps): SpaceProps, and chart (the chart id of the address), instance (InstanceRow: chart,
//   version, sync, health, roles, lead, agents), undefined when the space has no such chart.
// Words: strings-instance.ts. It may use frame.tsx (Frame, Back) to look like the other pages of spaces.
import { spacesHash } from "../chrome/pages";
import { Frame } from "./frame";
import type { InstanceProps } from "./props";
import { t } from "./strings-instance";

export function InstancePage({ lang, space, chart }: InstanceProps) {
  return (
    <Frame id="space-instance">
      <p className="eyebrow"><a className="spaces-back" href={spacesHash({ view: "space", space: space.id, tab: "team" })}>{space.title}</a></p>
      <h1>{chart}</h1>
      <p className="lead" data-stub="instance">{t(lang, "placeholder")}</p>
    </Frame>
  );
}
