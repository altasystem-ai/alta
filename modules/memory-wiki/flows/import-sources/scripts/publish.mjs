// Writes the wiki: keeps the syntheses the agents wrote in this run, then writes every page again from what the memory
// holds (its synthesis, its path moment by moment with each source, its links), the index, the timeline, the log, and
// the graph the pages of an app read. A synthesis that is not as asked is left out and said; its page keeps its path.
import { join } from "node:path";
import { writeDashboard } from "./dashboard.mjs";
import { done, folder, keepSyntheses, languageOf, locked, logLine, memoryHome, readJsonOr, step, writeJson, writeWiki } from "./lib.mjs";

const input = step();
const out = folder(input.writes.published);
const home = memoryHome(input);
const lang = languageOf(input);

const r = await locked(home, () => {
  const settings = readJsonOr(join(home, "state/settings.json"), {});
  if (settings.language !== lang) writeJson(join(home, "state/settings.json"), { ...settings, language: lang });
  const kept = keepSyntheses(home, input.reads.pages ?? input.reads.held, input.reads.synthesis ?? {});
  const wiki = writeWiki(home, lang);
  logLine(home, lang, `${input.flow?.id ?? "run"} ${input.run ?? ""}: ${wiki.pages} pages, ${wiki.moments} moments, ${kept.kept} syntheses`);
  return { ...kept, ...wiki, view: writeDashboard(input, home) };
});
writeJson(join(out, "published.json"), { ...r, left: Object.keys(input.left ?? {}) });
done(`${r.pages} pages, ${r.kept} syntheses written${r.refused.length ? `, ${r.refused.length} refused` : ""}${r.view.why ? ` (the page of the memory was not written: ${r.view.why})` : ""}`);
