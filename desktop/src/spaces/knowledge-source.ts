// Where the tab Knowledge sends the owner's gestures: the owner's server with this tab's token (the one the session
// took, journey/session.ts), or, beside the demo's source, the demo's gestures, every one refused.
import { knowledgeSource, type KnowledgeSource, type SpacesSource } from "@altasystem/ui-core";
import { knowledgeDemo } from "@altasystem/ui-core/testing";
import { takeToken } from "../journey/session";

const cache = new WeakMap<SpacesSource, KnowledgeSource>();

export function knowledgeSourceOf(source: SpacesSource): KnowledgeSource {
  let k = cache.get(source);
  if (!k) { k = source.mode() === "demo" ? knowledgeDemo() : knowledgeSource({ token: takeToken }); cache.set(source, k); }
  return k;
}
