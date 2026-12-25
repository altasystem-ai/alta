---
title: "Connect the author MCP"
type: guide
split: true
aside: false
description: "Give Claude Code, Claude Desktop or Cursor the tools of an author, locked in one folder: create, write and check content from a conversation."
---

# Connect the author MCP

You give your agent the tools of an author: it creates content from a skeleton, reads the guides and the standards, writes the files and checks them with the same rules as `alta lint`. Everything happens in one folder you choose. The server runs no command, opens no network connection, and never reads or writes outside that folder.

<Prereqs time="5 minutes">

- The `alta` command, [installed from the repository](https://docs.altasystem.ai/start/install#from-the-repository): the author server is part of it, not of the npm package.
- Claude Code, Claude Desktop, Cursor, or any client that speaks MCP.

</Prereqs>

<Steps>

<Step title="Choose the folder" id="root">

`--root` is the only folder the agent can see. Every path is relative to it: an absolute path, `..`, a hidden name or a symbolic link is refused, and only `.json`, `.md` and `.txt` files are written. Start with an empty folder for your content.

<template #code>

```sh [Terminal]
mkdir my-content
cd my-content
```

</template>
</Step>

<Step title="Add it to Claude Code" id="claude-code">

In the folder, add the server once. Claude Code starts it when it needs it, with the folder you were in as the root.

<template #code>

```sh [Terminal]
claude mcp add alta-author -- alta mcp --author --root .
```

</template>
</Step>

<Step title="Or add it to Claude Desktop or Cursor" id="desktop">

Desktop apps read a configuration file: Claude Desktop's `claude_desktop_config.json`, Cursor's `.cursor/mcp.json`. Add the server with the absolute path of your folder, then restart the app. If the app does not find `alta`, give its full path, as `which alta` prints it.

<template #code>

<!-- example: examples/mcp/mcp.json -->
```json [mcp.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Know its tools" id="tools">

The agent works in a loop: it looks up what it can make, reads the guide, creates a skeleton, writes, and checks until everything passes. Each problem comes back with the file, the field, the rule and the link to its fix.

| Tool | What it does |
|---|---|
| `world_genres`, `docs`, `schema` | what can be made, the guides and standards, the schema of a file |
| `executors`, `checks`, `step` | what a step can run and prove; check steps on their own |
| `world_scaffold` | creates the game's content from a skeleton, already checked (`scaffold`: a chart) |
| `list`, `read`, `write` | the files of the folder |
| `check` | checks a file or a folder, as `alta lint` |
| `pack` | the digest of a folder, without writing anything |

<template #code>

```text [What the agent calls]
world_scaffold { "genre": "quest-pack", "id": "my-pack", "dir": "my-pack" }
read           { "path": "my-pack/quests.json" }
write          { "path": "my-pack/quests.json", "content": "…", "overwrite": true }
check          { "path": "my-pack" }
```

</template>
</Step>

<Step title="Ask for content, then check it yourself" id="verify">

Ask your agent, for example: "Create a quest pack named my-pack with a step that names the assistant, and check it." When it is done, check the folder yourself: it is the same check.

<template #code>

```sh [Terminal]
alta lint my-pack
```

```text [Output]
ok   my-pack/quests.json (quests)
1 checked, 0 errors, 0 warnings
```

</template>
</Step>

</Steps>

<TryIt cmd="alta world dev my-pack">

Open the address it prints: what your agent wrote is in the game. Nothing runs on your machine.

</TryIt>

## Pitfalls

| Do | Avoid |
|---|---|
| One folder of content as the root | Your home folder as the root: the agent sees all of it |
| Check the whole folder: a guide only knows the quests and scenes of its folder | Checking one file alone, then wondering why a quest is unknown |
| Read what the agent wrote before you share it | Publishing without reading: the check proves the shape, not the meaning |

Known limits, said plainly: this is the author profile only. The server does not play the game, run an action or publish anything: `pack` gives a digest and writes nothing, and `alta publish` stays a command you run.

## Go further

- [MCP](https://docs.altasystem.ai/reference/mcp/): the servers, their tools and the consent rules.
- [Set up the author MCP](https://docs.altasystem.ai/reference/mcp/setup): every option.
- [Use with your agent](https://docs.altasystem.ai/start/agents): the other ways an agent reads these docs.

<NextSteps :items="[
  { title: 'Make a step that does it', text: 'What to ask your agent to write.', link: '/guides/quests/do-it-step', kind: 'guide' },
  { title: 'Validate in CI', text: 'The same check on every push.', link: '/guides/tools/validate-ci', kind: 'guide' },
  { title: 'MCP', text: 'The servers and their tools.', link: 'https://docs.altasystem.ai/reference/mcp/', kind: 'reference' },
]" />
