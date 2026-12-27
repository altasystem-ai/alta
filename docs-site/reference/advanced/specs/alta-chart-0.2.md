---
title: "alta.chart/0.2: the Agent Chart"
type: "reference"
---

# alta.chart/0.2: the Agent Chart

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-chart-0.2.md"><code>docs/standards/alta-chart-0.2.md</code></a> · <code>npm run docs:gen</code></p>

A **chart** is a folder that describes an agent, so that any compatible program can install it, run it on time and keep
it working. This page is the whole format. The first part, up to "Reference", is enough for a first chart; the reference
holds every field.

Status: **alpha**. This format can still change before its 1.0; a change is announced in the changelog.

Three words are used all along:

- the **person**: whoever installs the chart and uses the agent;
- the **host**: the program that installs the chart and looks after it;
- the **main agent**: the agent the person already talks to on that host, before any chart is installed.

Agent Chart sits on top of [Agent Plugins](https://agent-plugins.org), the open format for what an agent *can do*: its
skills and its tools. A chart says the rest: who the agent is, when it works, what it needs, what to ask the person, and
how to tell that it still works.

## A first chart

```
hello-agent/
├── chart.json
├── AGENTS.md
└── plugins/
    └── greet/
        ├── plugin.json
        └── skills/greet/SKILL.md
```

`chart.json`:

```json
{
  "schema": "alta.chart/0.2",
  "name": "hello-agent",
  "version": "1.0.0",
  "description": "Says hello every morning.",
  "agent": { "instructions": "AGENTS.md" },
  "automations": {
    "morning": {
      "schedule": { "daily": "09:00" },
      "prompt": "Say hello, with the skill greet."
    }
  }
}
```

`AGENTS.md`, what the agent is told about itself and its work:

```markdown
You are Hello. You are cheerful and brief. You answer in {{language}}.
```

`plugins/greet/` is an ordinary Agent Plugin. Nothing in it knows about the chart, and it works alone in any program
that reads Agent Plugins. Its `plugin.json`:

```json
{
  "$schema": "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json",
  "name": "greet",
  "version": "1.0.0"
}
```

and its `skills/greet/SKILL.md`:

```markdown
---
name: greet
description: Says hello in a way that fits the day. Use it to greet someone.
---

Look at the date. Greet the person in one sentence that fits the day of the week and the season.
```

That is a complete chart. The host creates the agent, gives it the skill, runs it at nine every morning, checks that it
does, and puts back what goes missing. Nothing of that has to be written.

## Ask the person something

A chart that needs an answer asks a question. Here the hour is chosen, and so is the city:

```json
"questions": {
  "hour": { "ask": "At what time?", "type": "time", "default": "09:00" },
  "city": { "ask": "Which city is the weather for?", "type": "text" }
},
"automations": {
  "morning": {
    "schedule": { "daily": "$hour" },
    "prompt": "Say hello, then give today's weather in {{answers.city}}."
  }
}
```

There are two ways to use an answer, and they are not interchangeable:

- in `chart.json`, `"$hour"` stands for the answer. In this version it is only for the hour of a `daily` schedule;
- in a text the agent reads, <code v-pre>{{answers.city}}</code> is replaced by the answer. Those texts are the instructions and the
  prompts, wherever they are written.

## Give it tools

An agent can do little until the chart says so. By default it can read its own files, use the skills of its plugins,
and call the tools their MCP servers bring. Everything else is listed in `tools`:

```json
"agent": {
  "instructions": "AGENTS.md",
  "tools": ["web.search", "web.fetch", "fs.write"]
}
```

The names come from one closed list, given in the reference. They are the same on every host.

An MCP server is never written in the chart. It goes in a plugin, in the file `mcp.json` that Agent Plugins defines, and
its tools are there for the agent with nothing more to say. For instance `plugins/github/mcp.json`, beside its
`plugin.json`:

```json
{
  "$schema": "https://agent-plugins.org/schemas/1.0.0/mcp.schema.json",
  "mcpServers": {
    "github": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@example/github-mcp"],
      "env": { "GITHUB_TOKEN": "${GITHUB_TOKEN}" }
    }
  }
}
```

The chart then says which version of the package runs, and how to ask for the token:

```json
"plugins": {
  "github": {
    "versions": { "npm:@example/github-mcp": "3.2.1" },
    "asks": { "GITHUB_TOKEN": { "label": "A GitHub token", "hint": "One that can only read issues.", "secret": true } }
  }
}
```

## Write to the person

An agent always has a place to talk on the host. To reach the person elsewhere, on a chat app, a chart needs a channel:

```json
"needs": {
  "channel": { "why": "The morning message arrives there." }
}
```

The chart does not say which one. The person picks theirs once, and every chart uses it. An agent of a chart that needs
a channel can write on it.

**Nothing is sent by itself.** The answer an agent gives at the end of an automation is kept by the host and goes
nowhere. To send a message, the prompt has to say so: "Send it on the channel."

## Work without an agent of its own

A chart can leave out `agent`. Its plugins and its automations then go to the main agent. This suits an ability
added to an agent the person already has:

```json
{
  "schema": "alta.chart/0.2",
  "name": "weekly-review",
  "version": "1.0.0",
  "description": "Looks back on the week, every Friday.",
  "automations": {
    "friday": { "schedule": { "cron": "0 17 * * 5" }, "prompt": "Do the weekly review, with the skill review." }
  }
}
```

## What an automation starts with

This is the point most often missed. Each run is a **new conversation**. The agent has:

- its instructions, its skills, its tools and its files;
- the prompt, with the date and the time.

It does **not** have what was said in other conversations, nor in the run before, nor what it remembers of the person.
A chart that needs any of that says where to find it: write it to a file in one run, read that file in the next. Some
hosts give more, and a chart must not count on it.

```json
"prompt": "Read notes/last.md if it is there. Suggest one thing to cook that is not in it. Then write today's dish in notes/last.md."
```

In a prompt, a path starts from the agent's own folder, not from the chart. That folder is kept from one run to the next, and from one version of the
chart to the next. Here the agent needs `fs.write` in its `tools`.

---

# Reference

`chart.json` is a JSON file in UTF-8, without comments. The only required fields are `schema`, `name`, `version` and
`description`. A field this page does not name is an error, so that a typing mistake is seen: what a host or a product adds
goes in `extensions`.

| Field | Type | What it says |
|---|---|---|
| `schema` | `"alta.chart/0.2"` | the version of this format; required |
| `name` | string | the name of the chart, for programs; required |
| `version` | string | `MAJOR.MINOR.PATCH`; required |
| `description` | text | what it does, in a sentence; required |
| `displayName` | text | its name for people; without it, `name` |
| `author` | `{ name, email?, url? }` | who made it. A library takes the name of the publisher from it: `Quiet Lab` is `quiet-lab` |
| `license`, `homepage`, `repository`, `keywords` | as in Agent Plugins | |
| `agent` | Agent | its agent |
| `agents` | `{ <id>: Agent }` | its agents, when there are several, or one whose id is not the name of the chart |
| `plugins` | `{ <folder>: Plugin }` | what there is to add about a plugin |
| `needs` | `{ <id>: Need }` | what must be there for it to work |
| `questions` | `{ <id>: Question }` | what to ask the person |
| `automations` | `{ <id>: Automation }` | the work done on a schedule |
| `checks` | `{ <id>: Check }` | how to tell it works, beyond what the host checks |
| `platforms` | a list of `macos`, `linux`, `windows` | the only systems it works on; without it, all |
| `requires` | a list of extension names | the extensions it cannot work without |
| `extensions` | `{ <name>: object }` | what a host or a product adds |

A chart has `agent` or `agents` or neither, never both. It holds at least one plugin, agent or automation.

**Names and ids.** `name` and every id of this format are lower-case letters, digits and single dashes, starting with a
letter: 2 to 41 characters for `name`, 1 to 32 for an id. `main` is taken. The folder has the name of the chart. A file
of the folder this page does not speak of (a `README.md`) is ignored.

**Texts.** A field of type *text* is a string, or one string per language: `{ "en": "At what time?", "fr": "À quelle
heure ?" }`. The host shows the person's language, else English, else the first one.

**Paths** written in `chart.json` start from the chart's folder, use `/`, and never leave it.

**Icon.** `assets/icon.png`, as in Agent Plugins. There is no field for it.

**Secrets.** No password, key or token is ever written in a chart. See `asks`, under Plugins.

## Agent

| Field | Type | Default |
|---|---|---|
| `instructions` | a path, or a list of paths | required |
| `displayName`, `description` | text | those of the chart |
| `plugins` | a list of plugin folders | every plugin of the chart |
| `tools` | a list of tools | none |
| `deny` | a list of tools | none |
| `model` | the id of a need | `model` |
| `channel` | the id of a need, or `false` | `channel`, when the chart has that need |

With `agent`, the id of the agent is the `name` of the chart. With `agents`, each key is an id. `"plugins": []` gives none.

**Instructions** are Markdown. They say who the agent is, how it works, and what it must not do. Several files are given
one after the other, in the order of the list.

**Its folder.** Each agent has a folder of its own, where the paths it uses start. The files of the chart are not in it,
two agents do not share one, and a new version of the chart never touches what the agent wrote there. The host lets the
person open it. The file tools are meant for this folder: a chart must not count on reading or writing elsewhere, and a
host that lets an agent out of it says so before installing.

### Tools

| Tool | What the agent can do |
|---|---|
| `fs.read` | read a file; allowed without asking |
| `fs.write` | create a file, or replace it |
| `fs.edit` | change a part of a file |
| `shell.run` | run commands on the machine |
| `web.search` | search the web |
| `web.fetch` | read a page at an address |
| `web.browse` | use a web browser: click, fill in, sign in |
| `channel.send` | write on its channel; allowed without asking when it has one |
| `agent.send` | write to another agent of the same chart, by its id. That starts a conversation with it, and its answer comes back |
| `mcp.<server>.<tool>` | one tool of an MCP server of its plugins; without a word, all of them are allowed |

There are two ways to hold back a server. Naming some of its tools in `tools` allows those and no other:
`"tools": ["mcp.github.list_issues"]`. Naming some in `deny` takes those away and keeps the rest. `deny` also takes back
`fs.read` or `channel.send`, and always wins over `tools`. What is in neither list is not allowed: there is no need to
deny `shell.run`.

A host never gives an agent more than this. When it gives less, it says so before installing: where it can only switch
several tools together, it leaves out the ones that would bring a tool the chart did not list.

`shell.run` gives the agent everything the person can do on the machine. A host may refuse it to a chart whose author it
does not know.

## Plugins

Each folder of `plugins/` that holds a `plugin.json` is an Agent Plugin of the chart, in version 1.0.0 or 1.1.0. It is
found by being there. Its files are not changed, and the host reads them as that standard says: a wrong skill is left
out, not the whole plugin. Hooks are not run in this version, and the host says so.

A plugin has an entry in `plugins`, under the name of its folder, only when there is something to add:

| Field | Type | What it says |
|---|---|---|
| `from` | `{ git, commit, path?, sha256 }` | where a plugin made by someone else was copied from |
| `versions` | `{ "npm:<package>" or "pypi:<package>": version }` | the exact version of a package the plugin leaves open |
| `asks` | `{ <VARIABLE>: { label, hint?, secret?, optional? } }` | the variables its MCP servers need, and the words to ask for them |
| `names` | `{ skills?: { <name>: <name here> }, servers?: { <name>: <name here> } }` | another name, on this machine, for a skill or a server of the plugin |
| `when` | Condition | given only then |

```json
"plugins": {
  "search": {
    "versions": { "npm:@example/search-mcp": "2.1.0" },
    "asks": { "SEARCH_API_KEY": { "label": "A key of the search service", "secret": true } }
  }
}
```

- **A plugin made by someone else** is copied into `plugins/`, whole and unchanged. `from` says where it was taken:
  `git` an https address, `commit` the 40 characters, `path` its folder in the repository, `sha256` the SHA-256 of one
  line per file, `<SHA-256 of the file> <size> <path>`, each ended by a newline, sorted by path. A chart is installed without downloading any plugin.
- **A package always runs at one exact version.** When `mcp.json` says `npx some-server` without a version, `versions`
  must give it.
- **A secret** is asked by the host, kept in its secret store, and given to that MCP server only, never to the agent. This is the only way for a chart to use a password or a key.
- **A program shipped inside a plugin** (a script of a skill, a server started from a file of the plugin) runs with the
  rights of the person. A host may refuse it to a chart whose author it does not know.
- **Two plugins may use the same name** for a skill or a server. The host keeps both, and `mcp.<server>` means both.
- **In a chart that has agents**, the plugins go to them. In a chart that has none, they go to the main agent.

**A plugin alone** can be installed too. The host treats it as a chart with that plugin, the name, version and
description of its `plugin.json`, and no agent: it goes to the main agent, or to the agent the person picks.

## Needs

What must be there for the chart to work, without naming a product. The person sets each one up once, and every chart
uses it.

| Kind | What it is |
|---|---|
| `model` | the language model the agent thinks with. Every agent needs one, so a chart writes it only to say more |
| `channel` | a chat app where the person and the agent write to each other |

| Field | Type | What it says |
|---|---|---|
| `why` | text | why, in the person's words |
| `features` | list | what it must be able to do. A model: `tools`, `vision`, `long-context`, `json`. A channel: `push` (write first), `reply` (somebody talks with the agent there: it gets a place of its own, a topic, a group or a channel, where the runtime can make one), `files`, `voice`, `buttons` |
| `strength` | `light`, `mid`, `strong`, `strongest` | a model only: how strong it should be, from small and fast to the best there is; `strong` by default. The host picks among the person's models, and says so when none is as strong: it never refuses for that |
| `optional` | boolean | it works without it |

The id of a need is its kind, or its kind, a dash and a word when there are several: `model-fast`, `channel-alerts`. An
agent names the one it uses: `"model": "model-fast"`. The person may answer two needs with the same thing.

When an optional channel is not set up, the agent has no `channel.send`. Its instructions should say what to do then.

## Questions

What the person chooses. A question is asked when the chart is installed, and the answer can be changed later.

| Field | Type | What it says |
|---|---|---|
| `ask` | text | the question; required |
| `type` | `text`, `number`, `boolean`, `time`, `choice` | required |
| `hint` | text | a sentence of help |
| `choices` | `{ <id>: text }` or `{ <id>: { label, hint? } }` | for `choice`: two or more; the answer is the id. `hint` is a sentence of help shown under that choice |
| `default` | a value of the type | the answer proposed |
| `optional` | boolean | may be left empty; `false` by default |
| `when` | Condition | asked only then. The question it depends on cannot have a `when` |

A `time` is `HH:MM`, on 24 hours, in the person's time zone. A question that was not asked has its
`default` for an answer. Without one, or left empty, it is an empty text in <code v-pre>{{answers.&lt;id>}}</code>: so a question used with `$`
needs a `default` when it is `optional` or has a `when`.
An answer is not a secret: never ask for a password here.

### Conditions

`when` ties something to an answer. It is an object with one key, the id of a question, and the answer that is needed,
or a list of them:

```json
"when": { "evening": true }
"when": { "style": ["short", "medium"] }
```

There is no *and*, no *or* and no *not*. A question with an empty answer matches nothing. `when` can be written on a
plugin, a question, an automation and a check.

### Marks

In instructions and prompts, these marks are replaced before the agent reads the text:

| Mark | Becomes |
|---|---|
| <code v-pre>{{answers.&lt;id>}}</code> | the answer to a question; `yes` or `no` for a `boolean`, the text of the choice, in the person's language, for a `choice` |
| <code v-pre>{{owner}}</code> | the name of the person |
| <code v-pre>{{language}}</code> | their language, in English: `French` |
| <code v-pre>{{timezone}}</code> | their time zone: `Europe/Paris` |

Any other <code v-pre>{{…}}</code> is an error. The files of a plugin are never changed, so a mark there stays as it is written: put it in
the prompt. When an answer changes, the texts are written again.

## Automations

| Field | Type | What it says |
|---|---|---|
| `schedule` | one of the three below | when; required |
| `prompt` | a string, or `{ "file": <path> }` | what to do; required |
| `agent` | the id of an agent, or `main` | who does it. Not needed with one agent, or with none; required with `agents` |
| `title` | text | its name for people |
| `when` | Condition | exists only then |

| Schedule | Meaning |
|---|---|
| `{ "daily": "09:00" }`, `{ "daily": "$hour" }` | every day at that time |
| `{ "every": "6h" }` | again and again, from the moment it is turned on: minutes `m`, hours `h` or days `d`, `5m` at least |
| `{ "cron": "0 8 * * 1-5" }` | minute, hour, day of the month, month, day of the week. Numbers only, with `*`, `,`, `-` and `/`; Sunday is `0` or `7`; when both days are given, either one is enough |

Times are in the person's time zone, and follow them when it changes. Another one is written beside a `cron`:
`{ "cron": "0 9 * * *", "timezone": "America/New_York" }`.

`"agent": "main"` gives the work to the main agent, in a chart that also has its own agents. The main agent keeps its
model, its tools and its instructions: a chart adds to it, and changes nothing it has. `tools` does not exist for it, so
a prompt for the main agent should not count on more than the plugins the chart brings.

A run the machine missed, because it was off, is not caught up. A run does not start while the one before is not over.

## Checks and repairs

The host watches what it installed, with no call to a model. Without a word in the chart:

| What it checks | When it fails |
|---|---|
| each agent is there, with its instructions, skills and tools | it is put back |
| each automation is there and turned on | it is put back |
| each automation ran when it should have: a run that was due did start, two hours later at most, or before the next one is due | the person is told, and can run it now |
| each MCP server is set up | it is put back |
| each need still answers | the person is told what to do: sign in again, for instance |

A repair that costs money, needs something typed, or would undo what the person changed or turned off is offered, never
done alone; a host that cannot tell offers it too. A repair that did not work is not tried forever. The person is told in
the host, and on their channel if they have one: the chart does nothing for that.

`checks` adds what only the author can know:

| Field | Type | What it says |
|---|---|---|
| `title` | text | what is checked, in words; required |
| `automation`, `late` | an automation, and a duration such as `3h` | how late a run may start before the person is told, in place of the two hours of the host. Nights and days with no run planned do not count |
| `file` | a path that starts with `~/` | this file is there |
| `url` | `http://127.0.0.1:<port>/…` | this address of the machine answers |
| `run` | an automation | what may put it right; it is always offered, never run alone |
| `when` | Condition | checked only then |

Each check has exactly one of `automation`, `file` or `url`:

```json
"checks": {
  "index-there": { "title": "The index of the notes is there", "file": "~/Notes/index.md", "run": "rebuild" }
}
```

## Extensions

What this page does not say goes in `extensions`, under a name made from a domain its author owns, written backwards, as
in Agent Plugins. The files an extension names are anywhere in the chart, by their path.

```json
"requires": ["com.example.dashboards"],
"extensions": {
  "com.example.dashboards": { "tabs": ["week"] }
}
```

- A host leaves out an extension it does not know, and says so. The rest of the chart is installed.
- When the name is also in `requires`, the chart cannot work without it: a host that does not know it refuses the
  chart, and says which one is missing.
- An extension can add. It never changes the meaning of a field of this page.
- An extension that gives an agent a right this page does not give must be shown with the other rights, before installing.

Use `requires` only when the agent would fail. If it would merely do less, leave it out.

## What a host does

A host is compatible with this version when it does all of this.

**Before installing**
1. It reads the whole folder without running anything, and refuses a chart with an error, saying where and why. A
   problem inside a plugin follows the rules of Agent Plugins instead.
2. It refuses a chart for another system, or one whose `requires` it does not know.
3. It shows what the chart will add and what it will be able to do: agents, automations, tools, MCP servers with their
   packages and addresses, needs, and what it leaves out.
4. It gets the answers, the needs and the secrets.

**Installing**

5. It sets up the plugins' servers, then creates the agents, then the automations. This order is fixed, and a chart has no
   install steps to write.
6. A chart is installed when what it adds is there and its needs answer. A check about an automation, or that has a
   `run`, waits for the first run.

**Afterwards**

7. It runs the checks regularly, at least once an hour, and repairs as said above.
8. For a new version, it shows again what it can do *more* than the one before: a tool, a server, a package, an address,
   a need, a secret, an automation. It replaces the chart's texts, and keeps the answers, the secrets and the files the
   agents wrote.
9. Removing the chart removes what it added, and only that: its agents, automations, skills and servers. The files its
   agents wrote are kept aside, not deleted. What another chart also uses stays, and so does the main agent.

## Limits

| | At most |
|---|---|
| `chart.json`, or one `.md`, `.json` or `.txt` file | 256 KB |
| the whole folder | 20 MB |
| a prompt, once the marks are replaced | 16,000 characters |
| plugins | 16 |

## Not in this version

The core holds only what has run on two different agent programs. These are left out on purpose, and some hosts offer them
as extensions (those of Alta OS are on [a page of their own](alta-chart-extensions-0.2)): agents of different charts talking to each other, workflows in several steps, install scripts, background
services, needs other than a model and a channel, one chart requiring another, prices and store pages.
