// Where the page of one instance reads beside the SpacesSource: the owner's server (its token, as
// the session keeps it for this tab), or, beside the demo's SpacesSource, the UI library's demo over the same files.
import { instanceSource, type SpacesSource, type InstanceSource } from "@altasystem/ui-core";
import { instanceDemo } from "@altasystem/ui-core/testing";
import { takeToken } from "../journey/session";

const sources = new WeakMap<SpacesSource, InstanceSource>();

/** The source that goes with `source`: the demo's beside the demo's, else the owner's server. One per SpacesSource. */
export function instanceSourceOf(source: SpacesSource): InstanceSource {
  let s = sources.get(source);
  if (!s) { s = source.mode() === "demo" ? instanceDemo() : instanceSource({ token: () => takeToken() }); sources.set(source, s); }
  return s;
}
