# Issue scout

An agent chart with an MCP server: the Scout reads GitHub issues through the GitHub MCP server, which comes in the
[Agent Plugin](https://agent-plugins.org) `plugins/github/`. The plugin leaves the token open; the agent names the
four tools it gets, and no other. Installing the chart asks for a GitHub token at the step that connects the server
(the token goes to the runtime's secret store, never into the chart), connects the server to the runtime, then creates
the agent, each with a plan card. Removing the chart takes the server and its token away.

Check it: `alta lint examples/chart-agent/issue-scout`.
