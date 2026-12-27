---
title: "alta-plugin-0.1: what Alta takes from an Agent Plugin"
type: "reference"
---

# alta-plugin-0.1: what Alta takes from an Agent Plugin

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-plugin-0.1.md"><code>docs/standards/alta-plugin-0.1.md</code></a> · <code>npm run docs:gen</code></p>

Status: **alpha**. Code: [`core/plugins/plugin.ts`](/reference/advanced/core-api/plugins-plugin) (the pure reader), [`core/plugins/policy.ts`](/reference/advanced/core-api/plugins-policy) (what it may do),
[`server/lib/plugin-files.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/plugin-files.mjs) (the files on disk), [`server/lib/registry.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/registry.mjs) (the version of a package). RFC 0073.

[Agent Plugins](https://agent-plugins.org) is an open format, kept by several companies, for a
folder that gives an agent skills and MCP servers. A plugin has no agent, no schedule, no need, no proof and no repair:
that is what an [Agent Chart](alta-chart-0.2) says. This page says what Alta reads of a plugin. It adds nothing to
the format: a plugin made for another program is read as it is.

## 1. What is taken

| In the plugin | Taken |
|---|---|
| `plugin.json` | its name, version, description, author, licence, addresses and keywords; its `displayName` in 1.1.0 |
| `skills/<name>/SKILL.md` | one skill per folder right under `skills/`, with the files beside it |
| `mcp.json` | its MCP servers: `stdio`, `streamable-http`, `sse` |
| `assets/icon.png` | its icon |
| `extensions["ai.altasystem"]` | what its author says to Alta |
| `hooks.json` | nothing: hooks are not run |
| `extensions` and folders of another namespace, `.claude-plugin`, `.codex-plugin`, `.cursor-plugin`, `openclaw.plugin.json`, `plugin.yaml`, `.mcp.json`, `agents/`, `commands/`, `hooks/` | nothing: they are for one other program |

Alta reads the versions **1.0.0 and 1.1.0**, known by the `$schema` of `plugin.json`; another version is refused. The
schemas are never downloaded. Alta reads a plugin itself, and never through the plugin command of a runtime: the
runtimes read fewer versions, and keep one of two skills or servers of the same name.

The compatibility is exactly that: the skills and the MCP servers of an Agent Plugin. A native plugin of OpenClaw,
Hermes or Claude Code is another format.

## 2. How it is read

Reading runs nothing, reaches no network and writes nothing.

- **Links.** Every path is resolved on disk first. A link that stays in the folder is what it points at. One that
  leaves it, or points at nothing, is never opened.
- **Only what is taken is opened.** Many plugins are the root of a whole repository: the rest of the folder is listed,
  not read. The files taken are 2,000 and 20 MB at most, and the folder has 50,000 paths at most.
- **A mistake stops only its own part**, as the format asks:

| The mistake | What is left out |
|---|---|
| `plugin.json` is missing, is not JSON, is of another version, or has a wrong field | the whole plugin |
| `plugin.json` has an unknown field, or `extensions` that is not an object | that field |
| a skill whose name is not its folder's, with no description, or with a file outside the plugin | that skill |
| `mcp.json` is not JSON, or is not of the version of `plugin.json` | every server |
| a server with an unknown field, a command or a folder outside the plugin, an address that is not https (http on this machine only) | that server |

Each thing left out is given with its name, whether it is a mistake (`invalid`) or a thing Alta does not use
(`ignored`), and one sentence in English and in French.

## 3. A skill of text, a skill with programs

A skill is **of text** when each of its files is one an agent reads or looks at: Markdown, plain text, JSON, YAML, TOML,
CSV, XML, HTML, CSS, a template, a PDF, an image, a font, a licence. Any other file counts as a program, and so does a
text whose first line names an interpreter (`#!`). The reader gives the list of the programs of each skill.

## 4. What a plugin may do

Code: [`core/plugins/policy.ts`](/reference/advanced/core-api/plugins-policy) (`judgePlugin`). The rule is the same for a plugin of a chart and for one installed
alone. The risk of a plugin is the highest of its parts:

| The plugin brings | What Alta does | Risk |
|---|---|---|
| skills of text only | installs them | `low` |
| an MCP server at an address | shows the address | `medium` |
| an MCP server from a package of npm or PyPI (`npx`, `uvx`, `uv tool run`) | shows the package and its version, which is fixed first (§5) | `high` |
| a program of its own: a skill with programs (§3), a file of the plugin as a command, any other command, a range of versions, a variable of `envDenied` ([alta-chart-extensions-0.2](alta-chart-extensions-0.2) §10a), a package that reads the plugin's files | refuses the whole plugin, unless its publisher is **verified** | `critical` |
| hooks | ignores them, and says so | |

A publisher is verified when the plugin is Alta's own, or comes from a repository whose publisher is `official` or
`verified` in its index ([alta-index-0.1](alta-index-0.1)). A refusal says that, then names each program.

## 5. A version is always fixed

A package is run at one exact version. When the plugin leaves it open (no version, or a tag such as `latest`), Alta
asks the registry which version that is today, shows it, and keeps it: the server runs that version until a new one is
agreed to. A version that cannot be looked up stops the install. Only the name of the package is sent.

A plugin that comes from a Git address is kept at one commit, with the digest of its files.

## 6. What is asked

A plugin cannot say which passwords it needs. Alta asks for:

- a variable of `env`, or a header, whose value is left open as `${NAME}` (or `Bearer ${NAME}`), as authors write it;
- a variable the author declares to Alta, or the chart that holds the plugin declares for it:

```json
"extensions": {
  "ai.altasystem": {
    "asks": {
      "SEARCH_API_KEY": {
        "label": { "en": "A key of the search service", "fr": "Une clé du service de recherche" },
        "hint": { "en": "Made on the page API keys", "fr": "À créer sur la page des clés d'API" },
        "secret": true, "optional": false, "server": "search"
      }
    }
  }
}
```

`server` is needed only when the plugin has several servers and none names the variable. Without a label, the name of
the variable is shown. A variable is a secret when its author says so, when it follows a scheme in a header, or when
its name says it (`KEY`, `TOKEN`, `SECRET`, `PASSWORD`, …). A secret goes to the runtime's secret store, never into a
file of Alta.

The author may also name each skill and server for people, in English and French. A program that does not know the
namespace ignores it:

```json
"extensions": { "ai.altasystem": {
  "skills":  { "<skill>": { "title": { "en": "…", "fr": "…" } } },
  "servers": { "<server>": { "title": { "en": "…", "fr": "…" } } }
} }
```

The author may also say what a library shows of the plugin when it is listed alone (§8). Without them, a library shows
its name and its `description` as they are, whatever the language, and lists it under no category:

```json
"extensions": { "ai.altasystem": {
  "title":       { "en": "…", "fr": "…" },
  "description": { "en": "…", "fr": "…" },
  "categories":  ["assistant"]
} }
```

`title` has 80 characters at most, `description` 400, `categories` 1 to 3 of the list of a chart
([alta-chart-extensions-0.2](alta-chart-extensions-0.2) §3). Alta leaves out a field that is not of this shape;
`alta repo index` refuses it.

## 7. A new version

What a new version adds is shown again before it is put in place (`pluginWidenings`): a server, another command,
address, variable or header, something new to ask, a program.

## 8. A plugin installed alone

Code: `chartOfPlugin` ([`core/plugins/chart.ts`](/reference/advanced/core-api/plugins-chart)), [`server/lib/plugin-add.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/plugin-add.mjs). A plugin is installed as a chart written
for it, so what holds for a chart (the plan, the proofs, a removal) holds for it:

- of kind `skill`, with one plugin, `plugin`, its files in `plugins/plugin/`; its id is the name of the plugin, or
  `plugin-<name>` when a chart could not have it;
- with the versions fixed (§5), and `from` (address, commit, folder, digest) when it comes from a Git address;
- with the title, the description and the categories its author says to Alta (§6), and always found in a library, with a
  category or without;
- with no agent: its skills and its servers go to one agent already on the machine, the main one or another (below);
- a skill or a server whose name is already taken on the machine is named `<chart>-<name>` (`names`, alta-chart §10b).

**The agent that gets it** is the value `to-agent` of that chart: the name of an agent in the runtime, `main` by
default. The agents proposed are those the installed charts made (`ideas: { agents: true }`, alta-chart §4).

- The main agent gets the skills; its tools are not written (RFC 0032).
- Another agent gets the skills in its own folder, and the tools of the plugin's servers beside those its chart allows
  (`agent.create` with `host: "<name>"`, alta-runtime `RenderInput.host`). Its texts, its model, its name and what its
  chart denies stay. When that agent is written again (an upgrade of its chart), it gets its plugins again.
- The proof is what the agent has: each skill (`skill { name, agent }`), and the tools of each server
  (`agent { id, server }`).
- The agent does not change once a part is installed (409 `AgentChanged`): the plugin is removed, then added again. An
  agent that is not on the machine is refused (409 `AgentMissing`), and one that already has a skill of that name
  (409 `SkillTaken`).
- A chart whose agent has a plugin is not removed before it (409 `HasPlugins`, `plugins`: their charts).

A runtime whose adapter does not write the tools of an agent already there refuses the step. Hermes does today.

`alta install <folder | https address of a repository>[#<folder in it>] [--agent <name>]`, and `POST /api/charts/plugin`
`{ source, write? }` (capability `install`), which answers what is taken, what is left out, the risk and what is asked,
and puts the chart in the folder of the owner's own charts when `write` is true. The repository is read without an
account; nothing of it is run. A plugin that §4 refuses is refused before anything is written.
