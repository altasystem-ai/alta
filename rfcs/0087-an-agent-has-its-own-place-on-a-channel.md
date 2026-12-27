# RFC 0087: An agent has its own place on a channel

| | |
|---|---|
| State | accepted |
| Format | `alta.chart/0.2` (the install plan), `alta.runtime/0.1` (`places`), the check `channel` (`agent` alone) |
| Issue | none |
| Authors | the maintainers |

## Problem

A chart brings an agent to talk with, and its install connects the channel. What is written there still goes to the
main agent: nothing routes a message to the new agent, and nothing says where to write to it. Seen on a real install: a
video sent for an agent was answered by another one.

## Proposal

- **The plan gives the agent its place.** An agent whose channel need asks for the feature `reply` gets a step
  `place-<agent>` after the parts: `channel.topics` on Telegram and WhatsApp, `channel.rooms` on Discord and Slack. Its
  hint says where to write to the agent, by the name the place has on the channel (the agent's, in the owner's
  language). The step is optional: on Telegram the owner creates the group first, so an
  update never waits for it.
- **A runtime says where it can**: `places`, the channels of `provides.channel` where it gives each agent a place.
  With no `places`, no step.
- **A check proves it**: `channel { id, agent }` passes when a topic, a group or a channel of that service goes to the
  agent.
- The machine's main agent has no such step (the channel itself is its place), nor has a need that goes to a channel
  group of its space (RFC 0020), which has its own.

## Alternatives

- **Send the whole conversation to the new agent.** The main agent would lose its channel at each chart added.
- **Let the main agent pass the message on.** It costs a turn, and the answer comes back in another voice.
- **A bot per agent.** One more token to create for each chart.

## Compatibility

Additive: `places` is optional in a manifest, and the feature `reply` keeps its meaning.
