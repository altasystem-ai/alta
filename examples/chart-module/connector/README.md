# connector (example)

A connector chart (RFC 0031, alta-chart §3c): `connects` says that installing it connects the machine to something of
the owner's, here a `source` the agents `read`. A store never lists it as a card (`listed: false`); the machine's
connections list it (`connections` of `alta.system/1`, `chart/connector@<space>` once installed in a space), and its
add drawer opens from there.

It gives the agents of its space the plugin `issue-tracker`, with one online MCP server, shared by the space
(`"share": "space"`), whose key is asked once at the server's step and kept in the runtime's secret store. Its part
`mcp-tracker` is written by hand so that the module has a part; its proof, `mcp { server: tracker }`, is read only.

A chart that uses it says so twice: `requires.charts` names `connector`, and `space.uses` names `mcp:tracker`. Its
catalog row then lists `{ "chart": "connector", "connects": "source", "connected": … }` in `uses`.

```sh
alta lint examples/chart-module/connector
```
