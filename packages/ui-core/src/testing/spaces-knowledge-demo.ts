// The owner's gestures on what a space knows, without a server (the static demo, the tests): every gesture refused as
// the demo source refuses it (403 `turned off`); what waits for a block is read from the demo's flows, as the server's
// `asking` rows would give it. Nothing talks to a server.
import { AltaError } from "../client";
import { heldRows, type KnowledgeSource } from "../flows/spaces-knowledge";
import { flowsDemo } from "./flows-demo";

export function knowledgeDemo(): KnowledgeSource {
  const off = () => Promise.reject(new AltaError(403, "turned off"));
  return {
    gesture: off, note: off, file: off, documentGesture: off, fileOf: off,
    held: space => flowsDemo().index().then(i => heldRows(i.asking, space), () => []),
  };
}
