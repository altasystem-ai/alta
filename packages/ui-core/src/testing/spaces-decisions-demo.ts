// The routes a decision is opened and answered through, without a server (the static demo, the tests), as a server
// started with --demo answers them: the runs, their files and what a pick offers are those of the flows demo
// (content/demo/flows.demo.json, built by scripts/flows-demo.mjs: the two runs of the example space that wait on a
// pick), no agreement is listed, and every gesture is refused (403 `turned off`). Nothing talks to a server.
import { AltaError } from "../client";
import type { DecisionsSource } from "../flows/spaces-decisions";
import type { FileView, RunDetail } from "../flows/flows";
import type { PickView } from "../flows/spaces-decisions";
import DEMO from "../../../../content/demo/flows.demo.json";

const demo = DEMO as unknown as { runs: Record<string, RunDetail>; runFiles: Record<string, FileView>; picks?: Record<string, PickView> };

export function decisionsDemo(o: { delay?: number } = {}): DecisionsSource {
  const later = <T>(f: () => T) => new Promise<T>((ok, ko) => setTimeout(() => { try { ok(f()); } catch (e) { ko(e); } }, o.delay ?? 0));
  const off = () => later<never>(() => { throw new AltaError(403, "turned off"); });
  const found = <T>(v: T | undefined, what: string): T => { if (v === undefined) throw new AltaError(404, what); return v; };
  return {
    run: id => later(() => found(demo.runs[id], `no run ${id}`)),
    runFile: (run, path) => later(() => found(demo.runFiles[`${run}:${path}`], `no file ${path} in the run`)),
    pick: (run, key) => later(() => found(demo.picks?.[`${run}:${key}`], `no pick ${key} in the run`)),
    agreements: () => later(() => ({ paused: false, agreements: [] })),
    answer: off, later: off, notify: off, offer: off, give: off, revoke: off, pause: off,
  };
}
