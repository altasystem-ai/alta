// Executor flow.remove { chart, flow }: the inverse of flow.add in a chart's removal (alta-chart-0.1 §9 `flows`). The
// flow leaves the flows of the machine (alta-flow-0.1 §7, as `alta-flow remove`); its runs stay, each with its own copy.
// Nothing runs: the folder is removed by this process.

import { libraryDir, removeFlow } from "../flows/store.mjs";
import { argsProblems } from "./args.mjs";

const t = (en, fr) => ({ en, fr });

export default {
  id: "flow.remove",
  validate(a) { return [...argsProblems("flow.remove", a), ...(a?.chart === undefined ? ["chart is required"] : [])]; },
  async probe(a) { return { there: !!libraryDir(a.flow) }; },
  plan(a, probe) {
    return {
      summary: `Take the flow ${a.flow} of the chart ${a.chart} off this machine`,
      title: t("Take the flow off", "Retirer le flow"),
      body: {
        en: `The flow ${a.flow} of the chart ${a.chart} leaves the flows of this machine${probe?.there === false ? " (it is not there any more)" : ""}. Its runs stay, each with its own copy.`,
        fr: `Le flow ${a.flow} du chart ${a.chart} quitte les flows de cette machine${probe?.there === false ? " (il n'y est déjà plus)" : ""}. Ses runs restent, chacun avec sa copie.`,
      },
      command: `alta-flow remove ${a.flow}`,
      writes: [`~/.local/state/alta/flows/flows/${a.flow}/ (removed)`],
      reversible: false,
    };
  },
  async run(a, { log } = {}) {
    try {
      const gone = removeFlow(a.flow);
      log?.(gone ? `removed ${a.flow}` : `${a.flow} was not on this machine`);
      return { ok: true };
    } catch (e) { return { ok: false, error: String(e?.message ?? e).slice(0, 300) }; }
  },
};
