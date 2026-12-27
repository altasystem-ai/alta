// The Flows console's demo source: content/demo/flows.demo.json as it is, the document `alta --demo` serves under
// /api/flows (built by scripts/flows-demo.mjs from the two example flows and the core's own run rules, so every run in
// it is one a real engine could have left). The reads answer what the document holds; the actions (start, answer,
// cancel, approve, upload) are simulated in memory with the same rules (core/flows/run.ts) and the same refusals as the
// server (docs/standards/alta-flow-0.1.md §12): 409 "not approved" with `unapproved`, 409 "engine not available" with
// `engine`, 409 with the new `files` when an approval does not match the digests, 400 "bad input" with `problems`.
// `{ readonly: true }` answers them 403 "turned off" as a server without --allow-flows does. Nothing talks to a server.
//
// The document: five runs of "Localize a video course" (one moving, with a failed try and its retry and three people
// asked; one waiting for people only; one failed after three rounds of the video check; one cancelled; one done), and
// "Translate a text and review it", never run, its files not approved yet.
import doc from "../../../../content/demo/flows.demo.json";
import { begin, cancel as cancelRun, checkInputs, keyOf, ready, settle, startRun, titleProblem, type Outcome } from "../../../../core/flows/run";
import type { Flow } from "../../../../core/flows/flow";
import { pickOutcome, pickProblem } from "../../../../core/flows/pick";
import type { PickView } from "../flows/spaces-decisions";
import { AltaError } from "../client";
import type { AskingRow, FileView, FlowDetail, FlowSummary, FlowsIndex, FlowsSource, Run, RunDetail, RunSummary } from "../flows/flows";

/** content/demo/flows.demo.json: what each route of /api/flows answers in demo. */
interface FlowsDemoDocument {
  index: FlowsIndex;
  flows: Record<string, FlowDetail>;
  /** `<flow>:<path>` → the file's view. */
  files: Record<string, FileView>;
  runs: Record<string, RunDetail>;
  /** `<run>:<path>` → the file's view. */
  runFiles: Record<string, FileView>;
  /** What a pick instance offers, by `<run>:<key>`. */
  picks?: Record<string, PickView>;
  digests: Record<string, Record<string, string>>;
}
const DOC = doc as unknown as FlowsDemoDocument;

/** The two example flows, as the demo document holds them (their flow.json). */
export const DEMO_FLOWS: Flow[] = Object.values(DOC.flows).map(d => d.flow);

const TERMINAL = ["done", "failed", "cancelled"];
const iso = (ms: number) => new Date(ms).toISOString();

/** One run in a list (server/flows/views.mjs `runSummary`). */
export function runSummary(run: Run): RunSummary {
  const all = Object.values(run.steps);
  return {
    id: run.id, ...(run.title ? { title: run.title } : {}), flow: { id: run.flow.id, version: run.flow.version }, state: run.state,
    ...(run.engine ? { engine: run.engine } : {}), ...(run.error ? { error: run.error } : {}), startedAt: run.startedAt, ...(run.endedAt ? { endedAt: run.endedAt } : {}),
    progress: { done: all.filter(x => x.state === "done" || x.state === "skipped").length, total: all.length },
    asking: TERMINAL.includes(run.state) ? 0 : all.filter(x => x.state === "asking").length,
  };
}
const newestFirst = (runs: RunSummary[]) => [...runs].sort((a, b) => b.startedAt.localeCompare(a.startedAt) || b.id.localeCompare(a.id));

export interface FlowsDemoOptions {
  /** The server does not answer. */
  fail?: boolean;
  /** No flow on this machine. */
  empty?: boolean;
  /** The server was started without --allow-flows: actions answer 403 "turned off". */
  readonly?: boolean;
  /** ms before each answer (the loading state). */
  delay?: number;
  /** The moment the actions happen at (default: now). */
  now?: number;
}

/** The demo's source (see the header). Each call starts from the document as it is. */
export function flowsDemo(o: FlowsDemoOptions = {}): FlowsSource {
  const now = () => o.now ?? Date.now();
  const runs = new Map<string, RunDetail>(o.empty ? [] : Object.entries(structuredClone(DOC.runs)));
  const ids = o.empty ? [] : Object.keys(DOC.flows);
  const unapproved = new Map(ids.map(id => [id, [...DOC.flows[id].unapproved]]));
  const detailOf = (id: string) => { if (!ids.includes(id)) throw new AltaError(404, `no flow ${id} on this machine`); return DOC.flows[id]; };
  const runOf = (id: string) => { const r = runs.get(id); if (!r) throw new AltaError(404, `no run ${id}`); return r; };
  // A flow of a space is kept under its key, `<space>--<id>` (alta-flow-0.1 §12), and so are its runs counted.
  const keyOfRun = (r: Run) => { const sp = (r as Run & { space?: string }).space; return sp ? `${sp}--${r.flow.id}` : r.flow.id; };
  const mine = (flow: string) => [...runs.values()].filter(d => keyOfRun(d.run) === flow).map(d => runSummary(d.run));

  const summary = (id: string): FlowSummary => {
    const { flow, problems } = detailOf(id);
    const list = mine(id);
    const n = (st: string) => list.filter(r => r.state === st).length;
    const last = newestFirst(list)[0];
    return {
      id: flow.id, version: flow.version, title: flow.title as FlowSummary["title"], ...(flow.summary ? { summary: flow.summary as FlowSummary["title"] } : {}),
      ...(id !== flow.id ? { key: id, space: id.slice(0, id.length - flow.id.length - 2) } : {}), ...(typeof (flow as Flow & { chart?: string }).chart === "string" ? { chart: (flow as Flow & { chart?: string }).chart } : {}),
      steps: flow.steps.length,
      by: { agent: flow.steps.filter(s => s.by === "agent").length, script: flow.steps.filter(s => s.by === "script").length, human: flow.steps.filter(s => s.by === "human").length },
      problems: [...problems], unapproved: [...(unapproved.get(id) ?? [])],
      runs: { total: list.length, running: n("running"), asking: n("asking"), failed: n("failed"), done: n("done"), cancelled: n("cancelled") },
      ...(last ? { last } : {}),
    };
  };
  const asking = (): AskingRow[] => [...runs.values()].filter(d => !TERMINAL.includes(d.run.state)).flatMap(({ run, flow }) =>
    Object.entries(run.steps).filter(([, x]) => x.state === "asking").flatMap(([key, x]) => {
      const s = flow.steps.find(y => y.id === x.step);
      if (!s) return [];
      return [{
        run: run.id, ...(run.title ? { runTitle: run.title } : {}), flow: flow.id, flowTitle: flow.title as AskingRow["flowTitle"], key, step: s.id,
        ...(x.item !== undefined ? { item: x.item } : {}), title: s.title as AskingRow["title"], ask: s.ask ?? "review", ...(s.to ? { to: s.to as AskingRow["to"] } : {}),
        ...(typeof (run as Run & { space?: string }).space === "string" ? { space: (run as Run & { space?: string }).space } : {}), since: x.startedAt ?? run.startedAt,
      }];
    })).sort((a, b) => a.since.localeCompare(b.since) || a.key.localeCompare(b.key));

  const wait = <T>(x: () => T) => new Promise<T>((ok, ko) => setTimeout(() => {
    try { if (o.fail) throw new AltaError(0, "network"); ok(structuredClone(x())); } catch (e) { ko(e); }
  }, o.delay ?? 0));
  const write = <T>(x: () => T) => wait(() => { if (o.readonly) throw new AltaError(403, "turned off"); return x(); });
  const refuse = (status: number, error: string, more: Record<string, unknown> = {}) => Object.assign(new AltaError(status, error, more.problems as string[] | undefined), more);
  /** Begins what may begin now (a person's step asks, the others run: the demo does not move them on by itself). */
  const advance = (f: Flow, r: Run): Run => { let x = r; for (const k of ready(f, x)) x = begin(f, x, k, iso(now())); return x; };
  const put = (d: RunDetail) => runs.set(d.run.id, { ...d, summary: runSummary(d.run) });
  const engines = DOC.index.engines;

  return {
    index: () => wait((): FlowsIndex => ({ flows: ids.map(summary), engines, asking: asking(), can: { write: !o.readonly }, demo: true })),
    flow: id => wait((): FlowDetail => ({ ...detailOf(id), unapproved: [...(unapproved.get(id) ?? [])], summary: summary(id) })),
    flowFile: (id, path) => wait((): FileView => {
      detailOf(id);
      const v = DOC.files[`${id}:${path}`];
      if (!v) throw new AltaError(404, `no file ${path} in the flow`);
      return v;
    }),
    runs: flow => wait(() => newestFirst([...runs.values()].filter(d => !flow || d.run.flow.id === flow).map(d => runSummary(d.run)))),
    run: id => wait((): RunDetail => { const d = runOf(id); return { ...d, summary: runSummary(d.run) }; }),
    runFile: (id, path) => wait((): FileView => {
      runOf(id);
      const v = DOC.runFiles[`${id}:${path}`];
      if (!v) throw new AltaError(404, `no file ${path} in the run`);
      return v;
    }),
    pick: (id, key) => wait((): PickView => {
      runOf(id);
      const v = DOC.picks?.[`${id}:${key}`];
      if (!v) throw new AltaError(404, `no pick ${key} in the run`);
      return v;
    }),
    start: (id, body) => write(() => {
      const { flow } = detailOf(id);
      const left = unapproved.get(id) ?? [];
      if (left.length) throw refuse(409, "not approved", { unapproved: [...left] });
      const problems = [...checkInputs(flow, body.inputs ?? {})];
      const tp = titleProblem(body.title);
      if (tp) problems.push(tp);
      const engine = body.engine ?? "local";
      if (!engines.some(e => e.id === engine)) problems.push("engine: local or inngest");
      if (problems.length) throw refuse(400, "bad input", { problems });
      if (!engines.find(e => e.id === engine)!.available) throw refuse(409, "engine not available", { engine });
      // The server's form of a run id: the day, then six letters or digits.
      const day = iso(now()).slice(0, 10).replace(/-/g, "");
      let rid = "";
      for (let n = runs.size; !rid || runs.has(rid); n++) rid = `${day}-${(n * 2654435761 >>> 0).toString(36).padEnd(6, "x").slice(0, 6)}`;
      const r = advance(flow, { ...startRun(flow, rid, body.inputs, iso(now()), body.title ? { title: body.title } : {}), engine });
      put({ run: r, flow, summary: runSummary(r), files: [] });
      return runSummary(r);
    }),
    upload: file => write(() => `/Users/maya/.local/state/alta/flows/uploads/${Math.random().toString(36).slice(2, 10)}/${file.name}`),
    answer: (id, body) => write(() => {
      const d = runOf(id);
      const x = d.run.steps[body.key];
      if (!x) throw refuse(400, "bad input", { problems: [`key: an instance of the run`] });
      if (x.state !== "asking" || TERMINAL.includes(d.run.state)) throw new AltaError(409, `${body.key} is ${x.state}, not waiting for an answer`);
      const s = d.flow.steps.find(y => y.id === x.step)!;
      if (s.ask === "pick") {
        const items = DOC.picks?.[`${id}:${body.key}`]?.items ?? [];
        const given = { picked: body.picked ?? [], ...(body.comment ? { comment: body.comment } : {}) };
        const problem = pickProblem(s, items, given);
        if (problem) throw refuse(400, "bad input", { problems: [problem] });
        const next = advance(d.flow, settle(d.flow, d.run, body.key, { ...pickOutcome(s, items, given), by: "demo" }, iso(now())));
        put({ ...d, run: next });
        return runSummary(next);
      }
      if (s.verdict && body.decision !== "yes" && body.decision !== "no") throw refuse(400, "bad input", { problems: ["decision: yes or no"] });
      if (body.decision === "no" && !body.comment?.trim()) throw refuse(400, "bad input", { problems: ["comment: required with a no"] });
      const out: Outcome = { ok: true, ...(body.decision ? { verdict: body.decision } : {}), ...(body.comment ? { comment: body.comment } : {}), note: body.text?.slice(0, 80) ?? (body.files?.length ? `${body.files.length} file(s)` : undefined), by: "demo" };
      const next = advance(d.flow, settle(d.flow, d.run, body.key, out, iso(now())));
      put({ ...d, run: next });
      return runSummary(next);
    }),
    cancel: id => write(() => {
      const d = runOf(id);
      if (TERMINAL.includes(d.run.state)) throw new AltaError(409, `the run is ${d.run.state}`);
      const r = cancelRun(d.run, iso(now()));
      put({ ...d, run: r });
      return runSummary(r);
    }),
    digests: id => wait(() => { detailOf(id); return { ...(DOC.digests[id] ?? {}) }; }),
    approve: (id, files) => write(() => {
      detailOf(id);
      const want = DOC.digests[id] ?? {};
      const same = Object.keys(want).length === Object.keys(files ?? {}).length && Object.entries(want).every(([p, h]) => files[p] === h);
      if (!same) throw refuse(409, "the folder changed since it was shown: read it again", { files: { ...want } });
      unapproved.set(id, []);
    }),
    mode: () => "demo",
  };
}

/** The key of an instance (re-exported for the tests). */
export { keyOf };
