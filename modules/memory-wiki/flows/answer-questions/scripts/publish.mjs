// Keeps the syntheses the agents wrote in this run, and writes the state the page Memory of the app reads. The pages
// themselves are written in the brain by the next step (brain.mjs). A synthesis that is not as asked is left out and
// said; its page keeps its path.
import { join } from "node:path";
import { writeView } from "./view.mjs";
import { done, folder, keepSyntheses, languageOf, locked, logLine, memoryCounts, memoryHome, readJsonOr, step, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.published);
const home = memoryHome(input);
const lang = languageOf(input);

const r = await locked(home, () => {
  const settings = readJsonOr(join(home, "state/settings.json"), {});
  if (settings.language !== lang) writeJson(join(home, "state/settings.json"), { ...settings, language: lang });
  const kept = keepSyntheses(home, input.reads.pages ?? input.reads.held, input.reads.synthesis ?? {});
  const held = memoryCounts(home);
  logLine(home, `${input.flow?.id ?? "run"} ${input.run ?? ""}: ${held.pages} pages, ${held.moments} moments, ${kept.kept} syntheses`);
  return { ...kept, ...held, view: writeView(input, home) };
});
writeJson(join(out, "published.json"), { ...r, left: Object.keys(input.left ?? {}) });
done(`${r.pages} pages, ${r.kept} syntheses written${r.refused.length ? `, ${r.refused.length} refused` : ""}${r.ended ? `, ${r.ended} claims ended by a later one` : ""}`,
  `${r.pages} pages, ${r.kept} synthèses écrites${r.refused.length ? `, ${r.refused.length} refusées` : ""}${r.ended ? `, ${r.ended} affirmations terminées par une plus récente` : ""}`);
