// Build steps that do it (inputs, run, check, human) and check them alone, before they go into a file.
import { actionStep, executorParams, fromInput, humanStep, stepProblems } from "@altasystem/sdk";

console.log(executorParams("channel.connect").map(p => `${p.name}:${p.kind}`).join(" "));

const connect = actionStep({
  id: "connect",
  title: { en: "Connect Telegram", fr: "Branche Telegram" },
  inputs: [{ id: "token", kind: "secret", label: { en: "Bot token", fr: "Jeton du bot" } }],
  run: "channel.connect",
  args: { channel: "telegram", token: fromInput("token") },
  check: { type: "channel", id: "telegram" },
});
const hello = humanStep({ id: "hello", title: { en: "Say hello from your phone", fr: "Dis bonjour depuis ton téléphone" }, human: "device", provenBy: "connect" });

console.log(stepProblems([connect, hello]).length);

connect.inputs[0].saves = "answers.token";
for (const p of stepProblems([connect, hello])) console.log(p.rule, p.context?.hint);
