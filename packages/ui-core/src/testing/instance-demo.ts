// The page of one instance without a server (the static demo, the tests): the demo machine's flows (flowsDemo), its
// catalog (the System view's demo, read from the charts' own chart.json) and no revision of an instance (its values
// read as their defaults). Nothing talks to a server.
import type { InstanceSource } from "../flows/instance";
import { flowsDemo } from "./flows-demo";
import { DEMO_CATALOG } from "./system-demo";

export function instanceDemo(): InstanceSource {
  const flows = flowsDemo();
  return {
    flows: () => flows.index(),
    charts: () => Promise.resolve(structuredClone(DEMO_CATALOG)),
    history: () => Promise.resolve([]),
    mode: () => "demo",
  };
}
