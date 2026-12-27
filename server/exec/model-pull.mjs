// Executor model.pull { model } (docs/standards/alta-chart-extensions-0.2.md §9, §13): downloads a local model with Ollama, as a
// job (it can take an hour). A chart lists the local models it needs in `models`; this is also the repair `model.pull`
// when one is gone or broken: it pulls the same model again, never another.
//
//   probe   ollama list                 is the model there already
//   run     ollama pull <model>         its lines give the phase (core/runs/phases.ts MODEL_PULL_PHASES): the layers
//                                       with their percentage, then "verifying sha256 digest" and "writing manifest"
//
// A download can stay on a bad connection for its whole length, and Ollama changes it only when nothing comes at all.
// Under SLOW_KB for 30 s the pull is stopped and started again, which keeps what is downloaded: at most
// NEW_CONNECTIONS times, each after twice the wait (engine/lib/alta_ollama.py does the same with the same numbers).
//
// Ollama is a program the card installs first when it is missing (`installs: { pkg: "ollama" }`). Nothing to undo: the
// model stays (`ollama rm` is the owner's). Proof: the step's own check (`model`, or `bin`).

import { bin } from "../lib/bins.mjs";
import { startJob } from "../lib/jobs.mjs";
import { runProgram } from "./proc.mjs";

export const MODEL = /^[a-z0-9][a-z0-9._/-]{0,80}(:[A-Za-z0-9._-]{1,40})?$/;
const say = (en, fr) => ({ en, fr });
const PERCENT = /(\d{1,3})%/;
const VERIFY = /verifying sha256 digest|writing manifest|removing any unused layers|^success/i;

const SLOW_KB = 2000;
const NEW_CONNECTIONS = 4;
const slowAfterMs = () => Number(process.env.ALTA_PULL_SLOW_AFTER ?? 30) * 1000;
const UNIT = { "": 0.001, K: 1, M: 1e3, G: 1e6, T: 1e9 };

/** The speed a line of `ollama pull` shows, in KB/s, or null. */
export function rateOf(line) {
  const m = /([\d.]+) ([KMGT]?)B\/s/.exec(line);
  return m ? Number(m[1]) * UNIT[/** @type {keyof typeof UNIT} */ (m[2])] : null;
}

/**
 * `ollama pull <model>`, on a new connection when the one it has stays slow. Resolves as `runProgram`.
 * @param {string} model
 * @param {{ signal?: AbortSignal, log?: (line: string) => void, onLine: (line: string) => void }} o
 */
export async function pullModel(model, { signal, log, onLine }) {
  for (let renewed = 0; ; renewed++) {
    const cut = new AbortController();
    let since = 0;
    const r = await runProgram(bin("ollama"), ["pull", model], {
      signal: signal ? AbortSignal.any([signal, cut.signal]) : cut.signal, timeoutMs: 3 * 60 * 60 * 1000, lines: "both",
      onLine: l => {
        onLine(l);
        const rate = rateOf(l);
        if (rate === null) { if (VERIFY.test(l.trim())) since = 0; return; }
        if (rate >= SLOW_KB) since = 0;
        else if (!since) since = Date.now();
        else if (renewed < NEW_CONNECTIONS && !cut.signal.aborted && Date.now() - since >= slowAfterMs() * 2 ** renewed) {
          log?.(`${model} comes slowly (${Math.round(rate)} KB/s): new connection, what is downloaded is kept`);
          cut.abort();
        }
      },
    });
    if (!cut.signal.aborted || signal?.aborted || r.code === 0) return r;
    await new Promise(done => setTimeout(done, Math.min(2000, slowAfterMs())));   // Ollama writes down how far each part is
  }
}

/** Is `model` in `ollama list`: true, false, or null when Ollama did not answer. */
export async function pulled(model, signal) {
  const r = await runProgram(bin("ollama"), ["list"], { signal, timeoutMs: 20000, lines: "both" });
  if (r.code !== 0) return null;
  const want = model.includes(":") ? model : `${model}:latest`;
  return r.stdout.split("\n").slice(1).some(l => { const n = l.trim().split(/\s+/)[0]; return n === model || n === want; });
}

export default {
  id: "model.pull",
  validate(a) {
    const p = Object.keys(a ?? {}).filter(k => k !== "model").map(k => `unknown argument ${k}`);
    if (typeof a?.model !== "string" || !MODEL.test(a.model)) p.push("model: a model name, such as llama3.2:3b");
    return p;
  },
  async probe(a) { return { there: await pulled(a.model) }; },
  plan(a, probe) {
    return {
      summary: `Download the local model ${a.model}`,
      title: say(`Download ${a.model}`, `Télécharger ${a.model}`),
      body: say(
        `Ollama downloads the model ${a.model} onto this machine. It can take a while: it goes on in the background and the step turns green when it is there.`,
        `Ollama télécharge le modèle ${a.model} sur cette machine. Ça peut prendre du temps : ça continue en arrière-plan et l'étape passe au vert quand il est là.`),
      command: `ollama pull ${a.model}`,
      writes: [say("the model, in Ollama's own folder", "le modèle, dans le dossier d'Ollama")],
      ...(probe?.there ? { already: say("This model is already here: it is checked again.", "Ce modèle est déjà là : il est vérifié à nouveau.") } : {}),
    };
  },
  /** @param {any} a @param {import("./proc.mjs").RunCtx} [ctx] */
  async run(a, { signal, log, progress } = {}) {
    const job = startJob();
    log?.(`pull of ${a.model} started`);
    progress?.("download");
    let verifying = false;
    const ended = pullModel(a.model, {
      signal, log,
      onLine: l => {
        if (VERIFY.test(l.trim())) { if (!verifying) { verifying = true; progress?.("verify"); } return; }
        const m = PERCENT.exec(l);
        if (m && !verifying) progress?.("download", Math.min(100, Number(m[1])));
      },
    }).then(r => {
      const ok = r.code === 0;
      log?.(ok ? `model ${a.model} pulled` : `pull of ${a.model} failed`);
      job.end(ok, ok ? undefined : r.stderrTail.at(-1) ?? `ollama ended with ${r.code}`);
      return r;
    });
    // A short pull answers with its end; a long one answers at once and goes on as a job.
    const first = await Promise.race([ended, new Promise(r => setTimeout(() => r(null), 1500))]);
    if (first && first.code !== 0) return { ok: false, error: first.stderrTail.at(-1) ?? `ollama ended with ${first.code}` };
    return { ok: true, job: job.id, running: !first };
  },
};
