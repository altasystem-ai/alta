// Test executor (tests/runs.test.ts) under the id pkg.install: reports progress by its phases, one unknown (ignored), (env.stepMs apart), stops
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
    // pkg.install's phases (download, weight 2; install, weight 1): 10 %, 50 % and 90 % of the whole run.
    for (const [phase, within] of [["download", 15], ["download", 75], ["nope", 99], ["install", 70]]) { progress(phase, within); await wait(env.stepMs ?? 50, signal); }
    return { ok: true };
  },
};
