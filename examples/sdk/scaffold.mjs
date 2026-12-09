// The files `alta chart new` writes, without writing them: a valid start for each kind of chart.
import { CHART_SCAFFOLD_KINDS, chartScaffold, validate } from "@altasystem/sdk";

console.log(CHART_SCAFFOLD_KINDS.join(", "));
for (const f of chartScaffold("my-agent", "agent")) {
  if (!f.path.endsWith(".json")) { console.log(f.path); continue; }
  const doc = JSON.parse(f.content);
  console.log(f.path, doc.schema, validate(doc).ok);
}
