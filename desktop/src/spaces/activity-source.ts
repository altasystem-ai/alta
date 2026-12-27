// Where the tab Activity and the cap of Settings › This Mac read: the owner's server (its token, as the session keeps it
// for this tab), or, beside the demo's SpacesSource, the UI library's demo over the same file the demo server reads.
import { activitySource, type ActivitySource, type SpacesSource } from "@altasystem/ui-core";
import { activityDemo } from "@altasystem/ui-core/testing";
import { takeToken } from "../journey/session";

const sources = new WeakMap<SpacesSource, ActivitySource>();
let live: ActivitySource | undefined;

/** The owner's server's activity source, one per page. */
export const liveActivity = (): ActivitySource => (live ??= activitySource({ token: () => takeToken() }));

/** The source that goes with `source`: the demo's beside the demo's, else the owner's server. One per SpacesSource. */
export function activitySourceOf(source: SpacesSource): ActivitySource {
  let s = sources.get(source);
  if (!s) { s = source.mode() === "demo" ? activityDemo() : liveActivity(); sources.set(source, s); }
  return s;
}
