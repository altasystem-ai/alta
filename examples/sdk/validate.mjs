// Validate a document in memory: its kind is read from its `schema` field.
import { validate } from "@altasystem/sdk";

const doc = {
  schema: "alta.quests/0.3",
  id: "my-pack",
  branch: "core",
  quests: [{
    uid: "core.my-pack.hello",
    title: { en: "Hello", fr: "Salut" },
    act: 1,
    giver: "daemon",
    steps: [{ id: "wave", kind: "manual", human: "judge", title: { en: "Wave at your agent", fr: "Fais signe à ton agent" } }],
    reward: { xp: 10 },
  }],
};

const ok = validate(doc);
console.log(ok.kind, ok.ok, ok.problems.length);

delete doc.quests[0].steps[0].kind;
const bad = validate(doc);
console.log(bad.ok, bad.problems[0].rule, bad.problems[0].field);
