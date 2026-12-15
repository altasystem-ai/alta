// Executors agent.create and agent.archive (docs/standards/alta-chart-0.1.md §9, §19): the agents of an installed Agent
// Chart, through the bound runtime's verbs `agent.render` and `agent.remove` (alta-runtime §4). The step's arguments
// { chart, agent } become the full RenderInput here (server/runtimes/render-input.mjs: files, model, tools,
// automations…); one the server cannot resolve goes as { chart, agent, error } so the card says why. Never `main` (the
// Daemon is not a chart's). Proof: the check `agent { id }`.

import { renderInput } from "../runtimes/render-input.mjs";
import { routed } from "../runtimes/route.mjs";
import { core } from "../lib/core.mjs";
export { agentTexts } from "../lib/agent-texts.mjs";

const SP = await core("spaces/spaces.ts");

// `space`: the instance's (core/charts/plan.ts adds it for a space other than default); the runtime's agent is then
// `<space>--<agent>` (alta-spaces-0.1 §5), in the input of both verbs.
const runtimeAgent = a => (SP.isSpaceId(a.space) ? SP.runtimeName(a.space, a.agent) : a.agent);
const fields = a => ({ chart: a.chart, agent: runtimeAgent(a) });
const render = a => ({ chart: a.chart, agent: runtimeAgent(a), ...renderInput({ chart: a.chart, agent: a.agent, space: a.space }) });

/** What the bound runtime's `agent.render` receives for a step `agent.create` (its runtime name, owner label, alta). */
export const renderOf = render;

export default {
  ids: ["agent.create", "agent.archive"],
  byId: { "agent.create": routed("agent.create", "agent.render", render), "agent.archive": routed("agent.archive", "agent.remove", fields) },
};
