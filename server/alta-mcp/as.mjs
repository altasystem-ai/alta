// Which agent of an instance a call is made as (RFC 0020 §6, "Which agent calls"). The token names the instance, never
// the agent: a tool that records an author declares `as`, the agent of the instance it speaks as. The server checks it
// against the chart (an agent of the instance that allows the tool) and gives the handler the checked agent; it is
// checked, not proven (RFC 0020, open question 3).
//
//   resolveAgent(chart, tool, args, takesAs) → { agent } | throws { code, message }
//
//   no agent of the instance allows the tool                    NotAllowed
//   `as` names no agent of the instance that allows the tool    AgentUnknown
//   several agents allow it and `as` is not given               AgentMissing
//   one agent allows it, `as` not given                         that agent
//   a tool without `as`                                         agent null (the tool records no author)

import { agentsAllowing } from "./instance.mjs";

export const REFUSALS = ["NotAllowed", "AgentUnknown", "AgentMissing"];
const refuse = (code, message) => { throw Object.assign(new Error(message), { code, refusal: true }); };

export function resolveAgent(chart, tool, args, takesAs) {
  const allowing = agentsAllowing(chart, tool);
  if (!allowing.length) refuse("NotAllowed", `no agent of this chart allows ${tool}`);
  if (!takesAs) return { agent: null };
  const as = args?.as;
  if (as !== undefined) {
    if (!allowing.includes(as)) refuse("AgentUnknown", `as: ${String(as)} is not an agent of this chart that allows ${tool} (${allowing.join(", ")})`);
    return { agent: as };
  }
  if (allowing.length > 1) refuse("AgentMissing", `as is needed: the agents ${allowing.join(", ")} of this chart allow ${tool}; give the one speaking`);
  return { agent: allowing[0] };
}
