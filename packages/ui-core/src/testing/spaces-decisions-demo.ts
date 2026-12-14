// The routes a decision is opened and answered through, without a server (the static demo, the tests), as a server
// started with --demo answers them: the demo's runs are those of the flows demo, which hold none of the queue's steps
// (404, as GET /api/flows/runs/<run> answers for an unknown run), no agreement is listed, and every gesture is refused
// (403 `turned off`). Nothing talks to a server.
import { AltaError } from "../client";
import type { DecisionsSource } from "../flows/spaces-decisions";

export function decisionsDemo(o: { delay?: number } = {}): DecisionsSource {
  const later = <T>(f: () => T) => new Promise<T>((ok, ko) => setTimeout(() => { try { ok(f()); } catch (e) { ko(e); } }, o.delay ?? 0));
  const off = () => later<never>(() => { throw new AltaError(403, "turned off"); });
  return {
    run: id => later(() => { throw new AltaError(404, `no run ${id}`); }),
    runFile: (_run, path) => later(() => { throw new AltaError(404, `no file ${path} in the run`); }),
    pick: (_run, key) => later(() => { throw new AltaError(404, `no pick ${key} in the run`); }),
    agreements: () => later(() => ({ paused: false, agreements: [] })),
    answer: off, later: off, notify: off, offer: off, give: off, revoke: off, pause: off,
  };
}
