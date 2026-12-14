// The tab Threads and the page of one instance without a server (the static demo, the tests): the demo machine's
// flows (flowsDemo), its catalog (the System view's demo, read from the charts' own chart.json) and no revision of
// an instance (its values read as their defaults). Stopping or pausing a thread is refused as the demo server
// refuses it (403 `turned off`). Nothing talks to a server.
import { AltaError } from "../client";
import type { SpacesThreadsSource } from "../flows/spaces-threads";
import { flowsDemo } from "./flows-demo";
import { DEMO_CATALOG } from "./system-demo";

export function spacesThreadsDemo(): SpacesThreadsSource {
  const off = () => Promise.reject(new AltaError(403, "turned off"));
  const flows = flowsDemo();
  return {
    stop: off,
    pause: off,
    flows: () => flows.index(),
    charts: () => Promise.resolve(structuredClone(DEMO_CATALOG)),
    history: () => Promise.resolve([]),
    mode: () => "demo",
  };
}
