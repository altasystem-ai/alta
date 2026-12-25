// Executor flow.remove { chart, flow }: the inverse of flow.add in a chart's removal (alta-chart-extensions-0.2 §9 `flows`). The
// flow leaves the flows of the machine (alta-flow-0.1 §7, as `alta-flow remove`); its runs stay, each with its own copy.
// Nothing runs: the folder is copied to the archive of the instance (alta-chart §15), as the owner may have changed it,
// then removed by this process. `space`: the instance's (a flow of a space other than default is
// kept apart, under the key `<space>--<flow>`, RFC 0020 §7).

import { cpSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { archiveSlot, releaseArchive } from "../lib/charts.mjs";
import { flowKey, libraryDir, removeFlow } from "../flows/store.mjs";
import { argsProblems } from "./args.mjs";

const t = (en, fr) => ({ en, fr });
const keyed = a => flowKey(a.flow, a.space);
const where = a => (keyed(a) === a.flow ? `flows/${a.flow}` : `spaces/${a.space}/${a.flow}`);

export default {
  id: "flow.remove",
  validate(a) { return [...argsProblems("flow.remove", a), ...(a?.chart === undefined ? ["chart is required"] : [])]; },
  async probe(a) { return { there: !!libraryDir(keyed(a)) }; },
  plan(a, probe) {
    return {
      summary: `Take the flow ${a.flow} of the chart ${a.chart} off this machine`,
      title: t("Take the flow off", "Retirer le flow"),
      body: {
        en: `The flow ${a.flow} of the chart ${a.chart} leaves the flows of this machine${probe?.there === false ? " (it is not there any more)" : ". Its folder, with any change made to it, goes to the archive"}. Its runs stay, each with its own copy.`,
        fr: `Le flow ${a.flow} du chart ${a.chart} quitte les flows de cette machine${probe?.there === false ? " (il n'y est déjà plus)" : ". Son dossier, avec ce qui y a été changé, part aux archives"}. Ses runs restent, chacun avec sa copie.`,
      },
      command: `alta-flow remove ${keyed(a)}`,
      writes: [`~/.local/state/alta/flows/${where(a)}/ (removed)`],
      reversible: false,
    };
  },
  /** @param {any} a @param {import("./proc.mjs").RunCtx} [ctx] */
  async run(a, { log } = {}) {
    try {
      const dir = libraryDir(keyed(a)), { dir: day, stamp } = archiveSlot(`alta-charts/${a.chart}`);
      const kept = join(releaseArchive(a.chart, a.space)?.dir ?? day, `flow-${keyed(a)}.${stamp}`);
      if (dir) { mkdirSync(join(kept, ".."), { recursive: true, mode: 0o700 }); cpSync(dir, kept, { recursive: true, verbatimSymlinks: true }); }
      const gone = removeFlow(keyed(a));
      log?.(gone ? `removed ${keyed(a)}` : `${keyed(a)} was not on this machine`);
      return { ok: true };
    } catch (e) { return { ok: false, error: String(e?.message ?? e).slice(0, 300) }; }
  },
};
