# RFC 0081: A chart ships up to sixteen flows

| | |
|---|---|
| State | accepted |
| Format | the bound of one list (`flows`) of the engine's extension, `alta.chart/0.2` |
| Issue | none |
| Authors | the maintainers |

## Problem

A chart lists the flows it ships, 1 to 8. A chart whose work is one subject seen from several sides reaches that
bound: a memory that imports, asks, transcribes, follows its sources, reads again with a second model, asks the
owner, reads older sources again and settles disagreements is nine flows, each started on its own and each with its
own agent or none. The ninth cannot be listed.

## Proposal

The list `flows` holds 1 to 16 folders. Nothing else changes: each flow is still a folder `flows/<flow id>` with a
valid `flow.json`, added by its own part `flow.add`, with the owner's approval of its files.

## Alternatives

- **A second chart for the flows over the bound.** They share the first chart's agents, scripts and folder: two
  charts would install, upgrade and be removed together, and say so nowhere.
- **Fewer, larger flows.** Two flows started by different things, or run by agents bound to different needs, are not
  one flow: a step cannot belong to an agent that is installed only when an optional need is bound.
- **No bound.** A bound keeps a plan card and a store page readable; sixteen is twice what any chart ships today.

## Compatibility

A larger bound: every chart valid before is valid after. An engine older than this change refuses a chart with more
than 8 flows, as before.
