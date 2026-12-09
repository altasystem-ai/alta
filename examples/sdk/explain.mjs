// Read a problem as an author: the field, the rule, how to fix it, and the page that explains it.
import { chartScaffold, formatProblem, ruleInfo, ruleUrl, validate } from "@altasystem/sdk";

const chart = JSON.parse(chartScaffold("my-agent", "agent").find(f => f.path === "chart.json").content);
chart.kind = "agnet";

for (const p of validate(chart).problems) {
  console.log(formatProblem(p, "chart.json"));
  console.log("fix:", ruleInfo(p.rule)?.fix);
  console.log("docs:", ruleUrl(p.rule));
}
