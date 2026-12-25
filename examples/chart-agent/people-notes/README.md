# People notes

An agent chart with an [Agent Plugin](https://agent-plugins.org). The files of the plugin are in `plugins/people/`, as its
author publishes them: a skill, and an MCP server from npm. The chart adds what the plugin does not say, the exact
version of that package (`versions`), and gives the plugin to its agent (`agents[].plugins`): the skill is copied in the
agent's workspace, the server is connected, its tools are allowed. `alta lint examples/chart-agent/people-notes`.
