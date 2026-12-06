// Read a problem as an author: the field, the rule, how to fix it, and the page that explains it.
import { formatProblem, ruleInfo, ruleUrl, validate } from "@altasystem/sdk";

const doc = {
  schema: "alta.quests/0.3",
  id: "my-pack",
  branch: "core",
  quests: [{
    uid: "core.my-pack.hello",
    title: { en: "Hello", fr: "Salut" },
    act: 1,
    giver: "daemon",
    steps: [{ id: "wave", kind: "manual", title: { en: "Wave at your agent", fr: "Fais signe à ton agent" } }],
    reward: { xp: 10 },
  }],
};

for (const p of validate(doc).problems) {
  console.log(formatProblem(p, "quests.json"));
  console.log("fix:", ruleInfo(p.rule)?.fix);
  console.log("docs:", ruleUrl(p.rule));
}
