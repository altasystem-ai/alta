// Who may write to the owner (RFC 0022 §5, `chart.owner-channel`): the lead of a space speaks for it; a member asks
// the owner through a flow's human step, so its question goes through the queue of decisions and its budget of
// messages. In a chart of space scope that gives its agents roles (`space.roles`, RFC 0020 §4), an agent that does not
// hold `lead` and may write on a channel itself (the runtime's `channel.send`, an agent's `channel`, a channel in
// `permissions.channels`) bypasses that budget: a warning, never an error. A chart that gives no role is installed as
// before (its channel binds to the owner's), and is not warned. Pure.

/** The scope a chart is installed in (RFC 0020 §3): `space.scope`, else `space` for an agent or team chart. */
export function chartScope(c: { kind?: unknown; space?: unknown }): "space" | "machine" {
  const said = c.space && typeof c.space === "object" ? (c.space as { scope?: unknown }).scope : undefined;
  if (said === "space" || said === "machine") return said;
  return c.kind === "agent" || c.kind === "team" ? "space" : "machine";
}

/** The roles a chart gives its agents (`space.roles`, RFC 0020 §4), or null when it gives none. */
export function rolesOf(c: { space?: unknown }): Record<string, unknown> | null {
  const roles = c.space && typeof c.space === "object" ? (c.space as { roles?: unknown }).roles : undefined;
  return roles && typeof roles === "object" && !Array.isArray(roles) && Object.keys(roles).length ? (roles as Record<string, unknown>) : null;
}

/** The agent that holds the role `lead` in the chart's `space.roles`, if any. */
export function leadOf(c: { space?: unknown }): string | undefined {
  const lead = rolesOf(c)?.lead;
  return typeof lead === "string" ? lead : undefined;
}

/** The warnings of a space chart whose members may write to the owner directly: `<field>: <message> (chart.owner-channel)`. */
export function ownerChannelWarnings(c: unknown): { rule: "chart.owner-channel"; field: string; msg: string; level: "warning" }[] {
  if (!c || typeof c !== "object" || Array.isArray(c)) return [];
  const chart = c as { kind?: unknown; space?: unknown; agents?: unknown };
  if (chartScope(chart) !== "space" || !rolesOf(chart) || !Array.isArray(chart.agents)) return [];
  const lead = leadOf(chart);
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
