---
title: "alta-plugin-0.1: what Alta takes from an Agent Plugin"
type: "reference"
---

# alta-plugin-0.1: what Alta takes from an Agent Plugin

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-plugin-0.1.md"><code>docs/standards/alta-plugin-0.1.md</code></a> · <code>npm run docs:gen</code></p>

Status: **alpha**. Code: [`core/plugins/plugin.ts`](/reference/advanced/core-api/plugins-plugin) (the pure reader), [`server/lib/plugin-files.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/plugin-files.mjs) (the files on disk).

[Agent Plugins](https://agent-plugins.org) is an open format, kept by several companies, for a
folder that gives an agent skills and MCP servers. A plugin has no agent, no schedule, no need, no proof and no repair:
that is what an [Agent Chart](alta-chart-0.1) says. This page says what Alta reads of a plugin. It adds nothing to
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
