---
title: Locality and online services
type: concept
description: "One word says how much a chart needs the network once installed, and a list says which online services, why, and what leaves the machine."
---

# Locality and online services

How much a chart needs the network once installed is said in one word, its locality, with the online services behind it: who, why, whether an account is needed, and what leaves the machine. People filter on the word, and read the list before they install.

**The engine works both out** from the model, the channel, the tools and the MCP servers of the chart. An author writes a service only when the engine cannot see it, in `extensions["ai.altasystem.engine"].external`; and `locality`, in the same place, only to promise a level.

## The three levels

| `locality` | Promise | In the list of services |
|---|---|---|
| `local` | once installed, it works with the network off, and never needs it | no service used at run time |
| `local-first` | everything it must do works offline; some extras use the network | every run-time service is optional (`"required": false`) |
| `cloud` | it does not work without the services it lists | at least one required run-time service: the list **is** what it needs |

The levels describe **run time**. Installing may still download something: that is a service with `"phase": ["install"]`, and it does not make a chart `cloud`.

A content chart holds data only: it is local by construction and says neither key (<ErrorRef id="chart.locality" />).

## A service

<!-- example: docs-site/.generated/services/external.json -->
```json [chart.json: extensions → ai.altasystem.engine]
(drawn from the example)
```

| Field | Says |
|---|---|
| `id`, `name` | the service, and its brand name (60 characters at most) |
| `purpose` | why the chart talks to it, one sentence the owner reads |
| `homepage` | optional: its https address |
| `hosts` | the host names it reaches (`api.telegram.org`), 1 to 16; one leading `*.` allowed, no address, no port, no path |
| `phase` | `run`, `install`, or both |
| `required` | `false` for an optional extra; default `true` |
| `account` | `none`, `free` or `paid`: does the owner need an account there |
| `signin` | the chart's own sign-in that connects that account |
| `data` | what leaves the machine at run time: `prompts`, `files`, `messages`, `contacts`, `calendar`, `audio`, `images`, `location`, `identifiers`, `usage`, `browsing`, or `none` |
| `when` | only for some answers to a question (or when a need is bound to one of a list of providers) |

A chart lists 24 services at most. A key or a password never appears here: the list names an account, and a credential reaches the machine through a [sign-in](/charts/concepts/sign-ins).

## A model and a channel are needs

Claude, ChatGPT or Telegram are never written in `external`: a model and a channel are [needs](/charts/concepts/needs), and the service comes from the provider the owner binds. The level of a chart covers its fixed services; the level of one install adds the providers bound. Before anyone binds, the store lists the worst case among the providers each need may take, and says "can run 100% local" when every need has a local one.

## It depends on the owner's choices

A service with a `when` counts only for that answer. The level of a chart holds for its default answers; the level of one install comes from the answers of its owner and the providers bound to its needs.

## What lint can prove {#what-lint-can-prove}

Lint cannot read everything: a skill's text may tell an agent to open any web page. It computes a **floor** from what the chart names in the closed lists, and refuses a chart that says it is more local than that floor, with the reason for each field:

| What the chart names | Effect |
|---|---|
| a part or a repair whose action reaches the network | at run time, `cloud` for a part, `local-first` for a repair; only to install, no effect on the level; in both cases a service must cover its hosts |
| an MCP server | `cloud` for an online address; no effect for a package, downloaded at install; a service must cover its hosts |
| a sign-in whose tool reaches the network | `cloud` if required, `local-first` if optional; a service must cover it |
| an agent's model from a provider that is not local | `cloud` (`local-first` for a fallback model); a service must cover it |
| a need whose providers are all online | `cloud`; an optional need counts for nothing until it is bound; its service is generated |
| the `sites` of a browser need | `cloud` (`local-first` if the need is optional); a service per site is generated |
| an agent's channel (Telegram, Slack…) | `cloud`; a service must cover its hosts |
| a tool that reaches the network wherever the agent chooses (`web.browse`, `web.search`, `web.fetch`, `channel.send`, `media.make`, `phone.act`) | at least `local-first`: the chart cannot be `local` |

In a chart that writes `external` or steps of its own, every network use lint can see must be covered by a service with the same phase and the same hosts (<ErrorRef id="external.undeclared" />), and a chart cannot say it is more local than the floor (<ErrorRef id="chart.locality-floor" />).

## What is not checked

Nothing enforces `locality` while the chart runs. It is a declaration checked against what the chart names, not a firewall: what an agent reaches at run time is bounded by its permissions and by the sandbox of the [runtime](/runtimes/) it runs on. A repository may test more: a chart that says `local` can be installed against fake programs with the network off, and its proofs must hold ([How charts are reviewed](/marketplace/review)).

## Where people see it

- In search: `alta search --locality local` lists what works offline ([Find and install a chart](/marketplace/find-and-install)).
- At the consent step, the first step of every install, before anything changes. For the chart of [the guide](/charts/guides/declare-services), it reads:

<!-- example: docs-site/.generated/services/consent.en.txt -->
```text [The consent step]
(drawn from the CLI)
```

A new version that adds a service, a host, a kind of data, makes a service required, or moves towards `cloud` asks the owner again. A repair or a background update never widens it.

<NextSteps :items="[
  { title: 'Needs', text: 'A model, a channel: what the owner binds.', link: '/charts/concepts/needs', kind: 'concept' },
  { title: 'Declare online services', text: 'Declare a service, step by step, with lint telling you what is missing.', link: '/charts/guides/declare-services', kind: 'guide' },
  { title: 'Every field of chart.json', text: 'locality, external and their rules.', link: '/reference/standards/chart#online-services', kind: 'reference' },
]" />
