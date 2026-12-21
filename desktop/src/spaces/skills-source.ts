// Where the tab Skills reads: the owner's server (its token, as the session keeps it for this tab), or, beside the
// demo's SpacesSource, the UI library's demo over the same file the demo server reads.
import { skillsSource, type SkillsSource, type SpacesSource } from "@altasystem/ui-core";
import { skillsDemo } from "@altasystem/ui-core/testing";
import { takeToken } from "../journey/session";

const sources = new WeakMap<SpacesSource, SkillsSource>();

export function skillsSourceOf(source: SpacesSource): SkillsSource {
  let s = sources.get(source);
  if (!s) { s = source.mode() === "demo" ? skillsDemo() : skillsSource({ token: () => takeToken() }); sources.set(source, s); }
  return s;
}
