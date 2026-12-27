// What the flows API shows (docs/standards/alta-flow-0.1.md §12): the summaries of flows and runs, the people asked,
// a file as text. Pure functions over data already read: the routes (server/routes/flows.mjs) give them what is on
// disk, the demo (scripts/flows-demo.mjs) what it built with the run's rules. Nothing here reads or writes a file.

const TERMINAL = ["done", "failed", "cancelled"];
export const MAX_FILE_VIEW = 256 * 1024;

/**
 * One run in a list: its state, its progress (instances done or skipped / all), how many wait for a person. `held`: the
 * instances answered whose answer the engine has not taken yet (store.mjs `heldAnswers`): they wait for nobody.
 * @param {any} run
 * @param {string[]} [held]
 */
export function runSummary(run, held = []) {
  const all = Object.values(run.steps ?? {}), over = TERMINAL.includes(run.state);
  // An instance that failed and begins again later: the run goes on, and this is what it waits on.
  const again = over ? undefined : all.find(x => x.state === "waiting" && x.error)?.error;
  return {
    id: run.id, ...(run.title ? { title: run.title } : {}), flow: { id: run.flow.id, version: run.flow.version },
    ...(typeof run.space === "string" && run.space !== "default" ? { space: run.space } : {}),
    state: run.state, ...(run.engine ? { engine: run.engine } : {}), ...(run.error ? { error: run.error } : {}), ...(run.failedStep ? { failedStep: run.failedStep } : {}),
    startedAt: run.startedAt, ...(run.endedAt ? { endedAt: run.endedAt } : {}),
    progress: { done: all.filter(x => x.state === "done" || x.state === "skipped").length, total: all.length },
    asking: over ? 0 : all.filter(x => x.state === "asking").length - held.length,
    ...(!over && held.length ? { held: held.length } : {}), ...(again ? { again } : {}),
  };
}

/** Newest first. */
export const newestFirst = runs => [...runs].sort((a, b) => String(b.startedAt).localeCompare(String(a.startedAt)) || String(b.id).localeCompare(String(a.id)));

/**
 * Every instance that waits for a person, all runs, oldest first. `pairs`: `{ run, flow }` (the run's own copy of the
 * flow). `countOf(run, key)`: how many items a pick offers (the caller reads its items.json), absent when unknown.
 * `heldOf(run)`: the instances answered already, whose answer the engine has not taken yet: not listed.
 * @param {{ run: any, flow: any }[]} pairs
 * @param {{ countOf?: (run: any, key: string) => number | undefined, heldOf?: (run: any) => string[] }} [opts]
 */
export function askingRows(pairs, { countOf, heldOf } = {}) {
  const rows = [];
  for (const { run, flow } of pairs) {
    if (TERMINAL.includes(run.state) || !flow) continue;
    const held = heldOf?.(run) ?? [];
    for (const [key, r] of Object.entries(run.steps ?? {})) {
      if (r.state !== "asking" || held.includes(key)) continue;
      const s = flow.steps.find(x => x.id === r.step);
      if (!s) continue;
      const count = s.ask === "pick" ? countOf?.(run, key) : undefined;
      rows.push({ run: run.id, ...(run.title ? { runTitle: run.title } : {}), flow: flow.id, flowTitle: flow.title, key, step: r.step,
        ...(r.item !== undefined ? { item: r.item } : {}), title: s.title, ...(r.block !== undefined ? { block: r.block } : { ask: s.ask }), ...(s.to ? { to: s.to } : {}),
        ...(Number.isInteger(count) ? { count } : {}), ...(typeof run.space === "string" ? { space: run.space } : {}), since: r.startedAt ?? run.startedAt });
    }
  }
  return rows.sort((a, b) => String(a.since).localeCompare(String(b.since)) || a.key.localeCompare(b.key));
}

/** One flow in the list. `runs`: the runs of this flow (any version), `problems`: checkFlow's, `unapproved`: the files to approve, `heldOf`: as askingRows. */
export function flowSummary({ flow, problems, unapproved, runs, key, space, heldOf }) {
  const steps = Array.isArray(flow.steps) ? flow.steps : [];
  const count = state => runs.filter(r => r.state === state).length;
  const last = newestFirst(runs)[0];
  return {
    id: flow.id, version: flow.version, title: flow.title, ...(flow.summary ? { summary: flow.summary } : {}),
    // A flow of a space other than default (RFC 0020 §7): its key in the library, `<space>--<id>`, and its space.
    ...(key && key !== flow.id ? { key } : {}), ...(space ? { space } : {}),
    // The chart whose agents do its agent steps (the flow's `chart`): with `space`, the instance whose flow it is.
    ...(typeof flow.chart === "string" ? { chart: flow.chart } : {}),
    steps: steps.length,
    by: { agent: steps.filter(s => s?.by === "agent").length, script: steps.filter(s => s?.by === "script").length, human: steps.filter(s => s?.by === "human").length },
    problems, unapproved,
    runs: { total: runs.length, running: count("running"), asking: count("asking"), failed: count("failed"), done: count("done"), cancelled: count("cancelled") },
    ...(last ? { last: runSummary(last, heldOf?.(last)) } : {}),
  };
}

/** A file as the page shows it: its text when it is UTF-8 text (at most 256 KB), else `binary`. */
export function fileView(path, buf, size = buf.length) {
  const head = buf.subarray(0, MAX_FILE_VIEW);
  if (head.includes(0)) return { path, size, binary: true };
  let text;
  // `stream` when cut at 256 KB: a character cut in the middle at the mark is not a sign of a binary file.
  try { text = new TextDecoder("utf-8", { fatal: true }).decode(head, { stream: size > MAX_FILE_VIEW }); }
  catch { return { path, size, binary: true }; }
  return { path, size, text, ...(size > MAX_FILE_VIEW ? { truncated: true } : {}) };
}
