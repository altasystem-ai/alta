// Where the tab Threads and the page of one instance read beside the SpacesSource: the owner's server (its token, as
// the session keeps it for this tab), or, beside the demo's SpacesSource, the UI library's demo over the same files.
import { spacesThreadsSource, type SpacesSource, type SpacesThreadsSource } from "@altasystem/ui-core";
import { spacesThreadsDemo } from "@altasystem/ui-core/testing";
import { takeToken } from "../journey/session";

const sources = new WeakMap<SpacesSource, SpacesThreadsSource>();

/** The source that goes with `source`: the demo's beside the demo's, else the owner's server. One per SpacesSource. */
export function threadsSourceOf(source: SpacesSource): SpacesThreadsSource {
  let s = sources.get(source);
  if (!s) { s = source.mode() === "demo" ? spacesThreadsDemo() : spacesThreadsSource({ token: () => takeToken() }); sources.set(source, s); }
  return s;
}
