// Who may write to the owner (RFC 0022 §5, `chart.owner-channel`): the lead of a space speaks for it; a member asks
// the owner through a flow's human step, so its question goes through the queue of decisions and its budget of
// messages. In a chart of space scope that gives its agents roles (`space.roles`, RFC 0020 §4), an agent that does not
// hold `lead` and may write on a channel itself (the runtime's `channel.send`, an agent's `channel`, a channel in
// `permissions.channels`) bypasses that budget: a warning, never an error. A chart that gives no role is installed as
// before (its channel binds to the owner's), and is not warned. Pure.

import { chartRoles, chartScope, LEAD_ROLE } from "../spaces/spaces";

/** The warnings of a space chart whose members may write to the owner directly: `<field>: <message> (chart.owner-channel)`. */
export function ownerChannelWarnings(c: unknown): { rule: "chart.owner-channel"; field: string; msg: string; level: "warning" }[] {
  if (!c || typeof c !== "object" || Array.isArray(c)) return [];
  const chart = c as { kind?: unknown; space?: unknown; services?: unknown; hooks?: unknown; agents?: unknown };
  const roles = chartRoles(chart);
  if (chartScope(chart) !== "space" || !Object.keys(roles).length || !Array.isArray(chart.agents)) return [];
  const lead = roles[LEAD_ROLE];
  const out: { rule: "chart.owner-channel"; field: string; msg: string; level: "warning" }[] = [];
  chart.agents.forEach((a: any, i: number) => {
    if (!a || typeof a !== "object" || typeof a.id !== "string" || a.id === lead) return;
    const tools: unknown = a.permissions?.tools?.allow;
    const sends = Array.isArray(tools) && tools.includes("channel.send");
    const channel = typeof a.channel === "string" || (a.channel && typeof a.channel === "object" && a.channel.kind !== "none");
    const channels = Array.isArray(a.permissions?.channels) && a.permissions.channels.length > 0;
    const field = sends ? `agents[${i}].permissions.tools.allow` : channel ? `agents[${i}].channel` : `agents[${i}].permissions.channels`;
    if (sends || channel || channels) out.push({ rule: "chart.owner-channel", field, level: "warning",
      msg: `${a.id} is a member of its space (not its lead) and may write to the owner on a channel, outside the budget of messages: let the lead speak to the owner, and ask through a flow's human step` });
  });
  return out;
}
