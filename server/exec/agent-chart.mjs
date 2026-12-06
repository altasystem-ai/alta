// Executors agent.create and agent.archive (docs/standards/alta-chart-0.1.md §9, §19): the agents of an installed Agent
// Chart, through the bound runtime's verbs `agent.render` and `agent.remove` (alta-runtime §4). The step's arguments
// { chart, agent } become the full RenderInput here (server/runtimes/render-input.mjs: files, model, tools,
// automations…); one the server cannot resolve goes as { chart, agent, error } so the card says why. Never `main` (the
// Daemon is not a chart's). Proof: the check `agent { id }`.

import { renderInput } from "../runtimes/render-input.mjs";
import { routed } from "../runtimes/route.mjs";
export { agentTexts } from "../lib/agent-texts.mjs";

const fields = a => ({ chart: a.chart, agent: a.agent });
const render = a => ({ chart: a.chart, agent: a.agent, ...renderInput({ chart: a.chart, agent: a.agent }) });

export default {
  ids: ["agent.create", "agent.archive"],
  byId: { "agent.create": routed("agent.create", "agent.render", render), "agent.archive": routed("agent.archive", "agent.remove", fields) },
};
