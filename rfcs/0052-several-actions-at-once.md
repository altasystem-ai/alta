# RFC 0052: Several actions at once, and nothing waits without its instructions

| | |
|---|---|
| State | accepted |
| Format | the table of executors (`lock`, `channel.topics`), the plan card (`todo`), `alta.chart/0.1` (`connects`), `alta.spaces/0.1` and `alta.system/1` (`channels` removed) |
| Amends | [RFC 0033](0033-a-lock-per-target.md) (locks), [RFC 0031](0031-machine-connections.md) §3 (what a channel is used for) |
| Issue | none |
| Authors | the maintainers |

## Problem

1. Every action held the whole machine. One that only waited for a person (a message awaited in a group) refused
   everything else for minutes.
2. An action could wait for a person without a word on the screen, then end as a failure when nothing came. A group not
   created yet looked like a broken install.
3. The group with one topic per agent had no action of its own: it was made by a script of the install, once.
4. A channel had a direction, `talk` or `read`. It changed nothing: agents read what is sent to them and answer it. The
   word "Talk" alone told the owner that messages were not read, which is false.

## Proposal

1. **`lock` names what the run changes**: `runtime`, `programs`, `{ only: "<name>" }` for one thing of its own, `machine`
   (the first two), `project`, `all`, `none`. A wait for a person (`ctx.person`) holds nothing.
2. **`todo` on a plan card**: what a person does in the service first, in order, with what is already done. While a step
   is left the card is `blocked`, so no run starts and waits. The page shows one step at a time and plans again to see it
   done.
3. **`channel.topics { channel }`**: the owner's own group, one topic per agent, General for the main agent. Agents
   created later get their topic by themselves.
4. **A channel has no direction.** `connects.directions` is for a source only (`read`, `send`). `channels` leaves the
   spaces file and the machine's document, with its route and `alta space channel`. Reading the owner's other
   conversations is an access of its own, asked by the chart that needs it.

## What does not change

Each run has its plan card, its agreement, its secrets, its journal lines and its result. What a source is used for.

## Compatibility

None is kept: a spaces file with `channels` and a chart with a direction on a channel are refused, with the field named.

## Alternatives

- **A queue in the engine.** The page already holds the plan and the agreement; waiting there keeps the engine simple and
  lets the person leave the queue.
- **Renaming the two directions.** A better word for something that changes nothing is still something to understand.
