// Executors agent.create and agent.archive (docs/standards/alta-chart-extensions-0.2.md §9, §19): the agents of an installed Agent
// Chart, through the bound runtime's verbs `agent.render` and `agent.remove` (alta-runtime §4). The step's arguments
// { chart, agent } become the full RenderInput here (server/runtimes/render-input.mjs: files, model, tools,
// automations…); one the server cannot resolve goes as { chart, agent, error } so the card says why. agent.archive's
// input is { chart, agent, archive }. Never `main` (the
// Daemon is not a chart's). Proof: the check `agent { id }`.

import { renderInput } from "../runtimes/render-input.mjs";
import { routed } from "../runtimes/route.mjs";
import { core } from "../lib/core.mjs";
import { topicsAfter } from "./channel-topics.mjs";
import { releaseArchive } from "../lib/charts.mjs";
export { agentTexts } from "../lib/agent-texts.mjs";

const SP = await core("spaces/spaces.ts");

// `space`: the instance's (core/charts/plan.ts adds it for a space other than default); the runtime's agent is then
// `<space>--<agent>` (alta-spaces-0.1 §5), in the input of both verbs.
// `main: true` (RFC 0032): the agent is the machine's main agent; the runtime's agent is `main`, and the verbs' input says
// `main: true` so the adapter gives (or takes back) its skills and automations only. `host` (alta-plugin-0.1 §8): the same
// for another agent already there, the one chosen for a plugin installed alone; the input then has `host`, what the
// runtime needs to write that agent's tools.
const runtimeAgent = a => (a.host !== undefined ? a.host : a.main === true ? SP.MAIN_AGENT : SP.isSpaceId(a.space) ? SP.runtimeName(a.space, a.agent) : a.agent);
// agent.remove also gets `archive`: today's folder of the archive of the instance being removed (alta-chart §15), where
// the adapter copies the agent's workspace before the runtime deletes the agent.
const fields = a => { const archive = releaseArchive(a.chart, SP.isSpaceId(a.space) ? a.space : undefined); return { chart: a.chart, agent: runtimeAgent(a), ...(a.main === true ? { main: true, skills: mainSkills(a), automations: mainAutomations(a) } : a.host !== undefined ? { host: hostPart(a), skills: mainSkills(a) } : {}), ...(archive ? { archive } : {}) }; };
const render = a => ({ chart: a.chart, agent: runtimeAgent(a), ...renderInput({ chart: a.chart, agent: a.agent, space: a.space }) });
const hostPart = a => /** @type {any} */ (renderInput({ chart: a.chart, agent: a.agent, space: a.space })).host ?? {};
// What agent.remove takes back from the main agent (RFC 0032): the skill ids and automation keys of the agent's entry.
const mainSkills = a => (/** @type {{ skills?: { id: string }[] }} */ (renderInput({ chart: a.chart, agent: a.agent, space: a.space })).skills ?? []).map(k => k.id);
const mainAutomations = a => (/** @type {{ automations?: { key: string }[] }} */ (renderInput({ chart: a.chart, agent: a.agent, space: a.space })).automations ?? []).map(k => k.key);

/** What the bound runtime's `agent.render` receives for a step `agent.create` (its runtime name, owner label, alta). */
export const renderOf = render;

const create = routed("agent.create", "agent.render", render);

export default {
  ids: ["agent.create", "agent.archive"],
  byId: { "agent.create": { ...create,
    // A new agent gets its topic in the owner's group, when there is one.
    async run(a, ctx) { const r = await create.run(a, ctx); if (r?.ok && a.main !== true && a.host === undefined) await topicsAfter(ctx); return r; } }, "agent.archive": routed("agent.archive", "agent.remove", fields) },
};
