# alta-architecture (example)

A project chart (RFC 0029, alta-chart §3b): `space.scope` is `project`, so it is installed once per project of a
space (`alta install alta-architecture --space <id> --project <id>`). Its one part, `project.kit`, installs a kit of
the engine's closed list into the project's folder; the chart ships no script. Its proof is `project-kit`.

It holds no agent, MCP server, flow, service or hook (`chart.project-scope`; an automation is the example `project-review`), names a kit of the list and
lists in `minds` the needs of kind mind whose providers pick the team's coding tools (`chart.project-kit`).
