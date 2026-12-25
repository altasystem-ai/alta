# RFC 0071: Agent Plugins in a chart, and a plugin installed alone

| | |
|---|---|
| State | draft |
| Format | `alta.chart/0.1` (the field `plugins`, in place of `skills` and `mcp`), a new page `alta-plugin-0.1` |
| Issue | none |
| Authors | the maintainers |

## Problem

Agent Plugins (agent-plugins.org) is the common format for skills and MCP servers. A plugin published elsewhere cannot be
installed in Alta, and the skills of a chart cannot be installed elsewhere without being packed again. The chart has its
own way to say the same two things: `skills` and `mcp`.

## Proposal

1. **Alta reads a plugin itself** (`alta-plugin-0.1` §1 to §3), in versions 1.0.0 and 1.1.0, and never through the plugin
   command of a runtime. The runtimes read 1.0.0 only, and keep one of two skills or servers of the same name.
2. **One rule of safety** (`alta-plugin-0.1` §4 to §7), for a plugin of a chart and for one installed alone. A program of
   the plugin's own is kept for verified publishers, with a risk level of its own, `critical`.
3. **A chart holds plugins.** The files of each one are in the chart's folder, unchanged; an agent names the ones it uses.
   One that comes from elsewhere is copied there with where it comes from: its address, its commit and the digest of its
   files. So a chart installs without the network, and its digest covers its plugins.
4. **A plugin alone is installed as a chart** that Alta writes for it.

## Compatibility

`skills` and `mcp` leave the chart: every chart of this repository moves at once, and nothing reads the old fields.

## Security and privacy

A plugin is written by anyone. Reading it runs nothing. What it would run is named before the install, at a version that
does not move. A program of its own is refused unless its publisher is verified, because no registry keeps it and no
review saw it. A variable that changes how programs are found or loaded counts as a program. What a skill of text tells
an agent stays a risk of any skill: the agent's permissions hold it.

## Alternatives

- **The chart is a plugin.** Installed elsewhere, it would lose its agents, schedules, needs and repairs without a word.
- **Install through the runtime's plugin command.** See the first point.
- **A reference to a Git address, read at install.** The chart would need the network, and its digest would not cover
  what it runs.
- **Leave out only the skill that brings a program.** The plugin would be installed in part, and its other skills may
  need that one.

## Implementation and examples

`core/plugins/`, `server/lib/plugin-files.mjs`, `server/lib/registry.mjs`; then the chart's validator, plan and release,
the CLI and the app.
