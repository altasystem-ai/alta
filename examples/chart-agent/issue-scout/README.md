# Issue scout

An agent chart with an MCP server: the Scout reads GitHub issues through the GitHub MCP server, which the chart declares
in `mcp`. Installing it asks for a GitHub token at the step that connects the server (the token goes to the runtime's
secret store, never into the chart), connects the server to the runtime, then creates the agent, each with a plan card.
Removing the chart takes the server and its token away. `alta lint examples/chart-agent/issue-scout`.
