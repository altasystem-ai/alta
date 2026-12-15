// Test executor (tests/runs.test.ts) under the id project.kit (it holds the machine and its project): installs
// nothing, waits until it is cancelled (at most 5 seconds) (RFC 0033).

const waitCancel = signal => new Promise(ok => {
  const t = setTimeout(ok, 5000);
  signal.addEventListener("abort", () => { clearTimeout(t); ok(); }, { once: true });
});

export default {
  id: "project.kit",
  where: a => ({ space: a?.space ?? "default", project: a?.project }),
  validate() { return []; },
  plan(a) { return { summary: `Install the kit in ${a.project}` }; },
  async run(a, { signal }) { await waitCancel(signal); return { ok: true }; },
};
