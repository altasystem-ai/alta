// Test executor (tests/runs.test.ts) under the id project.run (lock "project"): runs nothing, waits until it is
// cancelled (at most 5 seconds), so that a test sees which other runs may go beside it (RFC 0033).

const waitCancel = signal => new Promise(ok => {
  const t = setTimeout(ok, 5000);
  signal.addEventListener("abort", () => { clearTimeout(t); ok(); }, { once: true });
});

export default {
  id: "project.run",
  where: a => ({ space: a?.space ?? "default", project: a?.project }),
  validate() { return []; },
  plan(a) { return { summary: `Ask the team of ${a.project}` }; },
  async run(a, { signal }) { await waitCancel(signal); return { ok: true, project: a.project }; },
};
