// Validate a document in memory: its kind is read from its `schema` field.
import { chartScaffold, validate } from "@altasystem/sdk";

const chart = JSON.parse(chartScaffold("my-agent", "agent").find(f => f.path === "chart.json").content);

const ok = validate(chart);
console.log(ok.kind, ok.ok, ok.problems.length);

chart.version = "1.0";
const bad = validate(chart);
console.log(bad.ok, bad.problems[0].rule, bad.problems[0].field);
