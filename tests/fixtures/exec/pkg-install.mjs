// Test executor (tests/runs.test.ts) under the id pkg.install: reports progress in steps (env.stepMs apart), stops
// when cancelled, and installs nothing.

const wait = (ms, signal) => new Promise((resolve, reject) => {
  const t = setTimeout(resolve, ms);
  signal.addEventListener("abort", () => { clearTimeout(t); reject(new Error("cancelled")); }, { once: true });
});

export default {
  id: "pkg.install",
  validate() { return []; },
  probe() { return { installed: true }; },
  plan(a) { return { summary: `Install ${a.pkg}`, writes: [`the ${a.pkg} package`], undo: { command: `brew uninstall ${a.pkg}` } }; },
  async run(a, { signal, progress, env }) {
    for (const [p, label] of [[10, "download"], [50, "unpack"], [90, "link"]]) { progress(p, label); await wait(env.stepMs ?? 50, signal); }
    return { ok: true };
  },
};
