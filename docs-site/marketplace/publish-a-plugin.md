---
title: Publish a plugin
type: guide
description: "Write an Agent Plugin that installs in Alta and in the other programs that read the format: its files, its keys, its data, its check and its repository."
---

# Publish a plugin

By the end of this page, a Git repository holds an [Agent Plugin](https://agent-plugins.org) with one skill and one MCP server. The same files install in Alta and in the other programs that read the format.

A plugin carries skills and MCP servers, nothing more. For an agent, a schedule, a sign-in or a repair, write [a chart](/charts/): a chart can hold the plugin.

```text [The files]
people/
  plugin.json
  mcp.json
  skills/
    note-a-person/
      SKILL.md
```

This plugin is in the repository, at `examples/chart-agent/people-notes/plugins/people`: the files below are drawn from it.

<Steps>

<Step title="Describe the plugin" id="manifest">

`plugin.json` is at the root of the folder:

<!-- example: examples/chart-agent/people-notes/plugins/people/plugin.json -->
```json [people/plugin.json]
(drawn from the example)
```

- **`$schema`** gives the version of the format. Write `1.0.0`: Alta reads `1.1.0` too, but not every program does.
- **`name`** is in lower-case letters and digits, with `-` or `.` inside, 64 characters at most.
- **`version`** has three numbers, such as `1.0.0`. Alta counts any other form as `0.0.0`.

Do not add a field the format does not have: Alta leaves it out, and another program may refuse the file.

</Step>

<Step title="Write a skill" id="skill">

One folder per skill, right under `skills/`:

<!-- example: examples/chart-agent/people-notes/plugins/people/skills/note-a-person/SKILL.md -->
```md [people/skills/note-a-person/SKILL.md]
(drawn from the example)
```

`name` is the name of the folder. `description` is required: the agent reads it to choose the skill.

</Step>

<Step title="Add an MCP server" id="mcp">

`mcp.json` is at the root, in the same version of the format as `plugin.json`:

<!-- example: examples/chart-agent/people-notes/plugins/people/mcp.json -->
```json [people/mcp.json]
(drawn from the example)
```

`type` is always written: `stdio` for a program, `streamable-http` or `sse` for an address. An online server has a `url` in `https`, and `headers` if it needs them.

**Write what the server keeps in `${PLUGIN_DATA}`.** It is a folder of the plugin's own, kept from one version to the next. Alta makes it before the server starts.

**Write a version** when you can: `@modelcontextprotocol/server-memory@2.2.4`. With no version, Alta fixes the one of the day of the install. A range, such as `^2.0.0`, counts as a program of the plugin's own.

</Step>

<Step title="Check it in a chart" id="check">

`alta lint` checks a chart, not a plugin's folder alone. Start an agent chart, and copy the plugin into it:

```sh [Terminal]
alta chart new plugin-try --kind agent
mkdir plugin-try/plugins
cp -R people plugin-try/plugins/people
```

In `plugin-try/chart.json`, declare the plugin, with the version of each package it leaves open:

<!-- example: examples/chart-agent/people-notes/chart.json#/plugins -->
```json [plugin-try/chart.json: plugins]
(drawn from the example)
```

Add `"plugins": ["people"]` to the agent in `agents`, then:

```sh [Terminal]
alta lint plugin-try
```

The first line starts with `ok`. One warning is expected, <ErrorRef id="chart.source-placeholder" />: the trial chart has no source yet. <ErrorRef id="chart.plugin-refused" /> or <ErrorRef id="chart.plugin-left" /> is about the plugin: `alta lint plugin-try --json` gives the whole sentence, with the skill or the server it names.

</Step>

<Step title="Publish the repository" id="publish">

Push the folder to a public Git repository, with `plugin.json` at its root:

```sh [Terminal]
cd people
git init
git add .
git commit -m "people 1.0.0"
git remote add origin https://git.example.org/someone/people
git push -u origin HEAD
```

Replace the address with yours. Anyone can now read the plan of the plugin, then install it:

```sh [Terminal]
alta install https://git.example.org/someone/people
```

For a new version, raise `version` in `plugin.json` and push. An installed plugin stays at its commit until its owner installs the new one.

</Step>

</Steps>

## Ask for a key {#asks}

Never write a key in the plugin. Leave the value open, as `${NAME}`:

```json [mcp.json: mcpServers]
"search": {
  "type": "stdio",
  "command": "npx",
  "args": ["-y", "@someone/search-server@1.4.0"],
  "env": { "SEARCH_API_KEY": "${SEARCH_API_KEY}" }
}
```

In a header, `"Bearer ${SEARCH_API_KEY}"` works too. Alta then asks for the key at install, under the name of the variable. To give it a label and say where to find it, add `asks` to `plugin.json`:

```json [plugin.json]
"extensions": {
  "ai.altasystem": {
    "asks": {
      "SEARCH_API_KEY": {
        "label": { "en": "A key of the search service", "fr": "Une clé du service de recherche" },
        "hint": { "en": "Made on the page API keys", "fr": "À créer sur la page des clés d'API" },
        "secret": true
      }
    }
  }
}
```

| Field | Says |
|---|---|
| `label` | what to give, in English and in French; required |
| `hint` | where to find it, in both languages |
| `secret` | `true` for a key: it goes to the runtime's secret store. Without it, Alta reads the name (`KEY`, `TOKEN`, `SECRET`…) |
| `optional` | `true` for a setting that may stay empty: the variable is then not set |
| `server` | the server that takes the variable, when the plugin has several and none names it |

The name of a variable is in capitals. `extensions` is part of the format: each program reads its own entry and leaves the others. A variable declared only here is asked by Alta alone, so name it in `mcp.json` too when the other programs need it.

## Stay installable without a verified publisher {#installable}

Alta refuses a plugin that brings a program of its own, unless its publisher is verified. These three kinds of parts are always accepted:

| Do | Avoid |
|---|---|
| Skills of text: Markdown, JSON, YAML, CSV, images, PDF | A script in a skill (`.py`, `.sh`, `.js`), or a text that starts with `#!` |
| A server published on npm or PyPI, run with `npx` or `uvx` | A server started from a file of the plugin (`./server.js`, `${PLUGIN_ROOT}`), or with `node`, `python` or `docker` |
| An online server, in `https` | An address in `http`, except on the machine itself |

A skill needs a script? Publish the script as an MCP server on npm or PyPI, and let the skill name its tools.

Alta does not run hooks. Keep nothing essential in `hooks.json`.

<NextSteps :items="[
  { title: 'Install a plugin', text: 'What is taken, what is asked, and how to put a plugin in a chart.', link: '/marketplace/install-a-plugin', kind: 'guide' },
  { title: 'Publish a chart', text: 'An agent with its plugins, listed in the store.', link: '/marketplace/publish', kind: 'guide' },
  { title: 'alta-plugin 0.1', text: 'What Alta reads of a plugin, field by field.', link: '/reference/advanced/specs/alta-plugin-0.1', kind: 'reference' },
]" />
