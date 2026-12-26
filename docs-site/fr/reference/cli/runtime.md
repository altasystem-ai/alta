---
title: "alta runtime"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta runtime: the runtimes agents run on: the adapters of the registry and what each can do, a skeleton adapter, the conformance charts against an adapter."
---


# `alta runtime`

The runtimes agents run on: the adapters of the registry and what each can do, a skeleton adapter, the conformance charts against an adapter.

<p class="alta-lang-note">Les descriptions et les sorties sont en anglais, comme la CLI.</p>

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta runtime list [--json] | new <id> | test <id> [--live] [--json]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Nom | | Description |
|---|---|---|
| `list\|new\|test` | **requis** | list: the adapters of the registry, the level of each capability (native, assisted, none), what they provide, and whether each runtime's chart is installed on this machine (read from its release records, offline). new: write a skeleton adapter in `runtimes/<id>/` of the current folder: its manifest with every capability none, adapter.mjs whose verbs answer "not yet" (describe and detect excepted), a test and its runtime chart; an id already taken is refused. test: run the conformance charts (hello, clock, drill) against an adapter: lint, required capabilities, degradation and binding on its manifest, and the expected result of each; with ALTA_SANDBOX=1, a temporary ALTA_USER_HOME and the fakes, its code too. |
| `id` | *facultatif* | new, test: the adapter's id, 2 to 32 lower-case letters, digits and dashes. |

</div>

## Options {#options}

<div class="alta-params">

| Nom | Type | Défaut | Description |
|---|---|---|---|
| `--json` | *flag* |  | Print the result (alta.runtimes/1, alta.runtime-test/1) as JSON. |
| `--live` | *flag* |  | test: also drive the verbs on the runtime itself, through the server's dispatcher, in the home ALTA_USER_HOME names (required): each conformance chart's agents rendered, checked, located, their automations turned on and off, then removed. It writes to that runtime: a test machine, or the sandbox with the fakes. |

</div>

## Codes de sortie {#exit-codes}

<div class="alta-params is-compact">

| Nom | Description |
|---|---|
| `0` | ok |
| `1` | problèmes trouvés |
| `2` | mauvais usage |
| `3` | pas dans cette version |

</div>

</div>
<div class="alta-api-code">

## Exemples {#examples}

<ToolTabs>
<template #cli>

<p class="alta-api-caption">The runtimes this version knows</p>

```sh [Terminal]
alta runtime list
```

```text [Sortie]
openclaw  OpenClaw · adapter 0.1.0 · runtime >=2026.11.0 · runs on the machine
  installed here: no (runtime-openclaw has no release on this machine)
  native    agent.persistent, agent.files, skills, schedule, channel, browser, mcp, multi-agent, permissions.tools, exec.allowlist, mind.choice, mind.local, transcription, voice, phones, accounts
  provides  mind: claude, codex, gemini, antigravity, local · channel: telegram, whatsapp, slack, discord, inbox · browser: agent-chrome, vm-chromium, owner-chrome
  repairs   service.restart, runtime.recover, runtime.link, runtime.rollback, runtime.settings, channel.reconnect, signin.refresh, automation.rerun

hermes  Hermes Agent · adapter 0.4.0 · runtime >=1.0.8 <1.1.0 · runs on the machine
  installed here: no (runtime-hermes has no release on this machine)
  native    agent.persistent, schedule, channel, browser, mcp, mind.choice, mind.local
  assisted  agent.files, skills, multi-agent, permissions.tools
  none      exec.allowlist, transcription, voice, phones, accounts
  provides  mind: claude, codex · channel: telegram · browser: agent-chrome, vm-chromium
  repairs   service.restart, runtime.recover, automation.rerun, runtime.link

2 runtimes in the registry
```

<p class="alta-api-caption">The conformance charts on an adapter</p>

```sh [Terminal]
alta runtime test openclaw
```

```text [Sortie]
ok   -      manifest                 openclaw passes the rules of alta.runtime/0.1
ok   hello  lint                     passes alta lint
ok   hello  capabilities             agent.persistent, agent.files, permissions.tools
ok   hello  on openclaw              ok
ok   hello  case on openclaw         ok
ok   hello  case without schedule    ok
ok   hello  case without agent.files blocked (Needs agent files; OpenClaw cannot give an agent its files.)
ok   clock  lint                     passes alta lint
ok   clock  capabilities             agent.persistent, agent.files, schedule (optional), permissions.tools
ok   clock  on openclaw              ok
ok   clock  case on openclaw         ok
ok   clock  case without schedule    degraded without automations[0]
ok   drill  lint                     passes alta lint
ok   drill  capabilities             agent.persistent, agent.files, schedule, channel, multi-agent, permissions.tools
ok   drill  on openclaw              ok
ok   drill  case on openclaw         ok
ok   drill  case without schedule    blocked (Needs schedules; OpenClaw cannot run them.)
ok   drill  case without multi-agent blocked (Needs agents that talk to each other; OpenClaw cannot connect them.)
ok   threads lint threads-lead        passes alta lint
ok   threads lint threads-member      passes alta lint
ok   threads thread.open              mapped to alta__thread_open, Alta's own server
ok   threads thread.read              mapped to alta__thread_read, Alta's own server
ok   -      adapter                  skipped: its code runs only with the sandbox on (ALTA_SANDBOX=1, a temporary ALTA_USER_HOME, the fakes on ALTA_BIN_PATH)
conformant: 0 failed, 23 checked
```

<p class="alta-api-caption">A skeleton adapter</p>

```sh [Terminal]
alta runtime new my-runtime
```

```text [Sortie]
created runtimes/my-runtime/runtime.json, runtimes/my-runtime/adapter.mjs, runtimes/my-runtime/adapter.test.mjs, runtimes/my-runtime/runtime-my-runtime/chart.json
next: fill runtime.json honestly (a capability it cannot enforce stays "none"), write detect, then each verb's plan first;
      `alta runtime test my-runtime` runs the conformance charts; when it passes, `npm run runtimes:gen` adds the adapter to the registry
```

<p class="alta-api-caption">The skeleton is honest: every chart is blocked</p>

```sh [Terminal]
alta runtime test my-runtime
```

```text [Sortie]
ok   -      manifest                 my-runtime passes the rules of alta.runtime/0.1
ok   hello  lint                     passes alta lint
ok   hello  capabilities             agent.persistent, agent.files, permissions.tools
ok   hello  on my-runtime            blocked (Needs agents; My Runtime cannot keep an agent.)
ok   hello  case without schedule    skipped: my-runtime lacks more than that
ok   hello  case without agent.files blocked (Needs agents; My Runtime cannot keep an agent.)
ok   clock  lint                     passes alta lint
ok   clock  capabilities             agent.persistent, agent.files, schedule (optional), permissions.tools
ok   clock  on my-runtime            blocked (Needs agents; My Runtime cannot keep an agent.)
ok   clock  case without schedule    skipped: my-runtime lacks more than that
ok   drill  lint                     passes alta lint
ok   drill  capabilities             agent.persistent, agent.files, schedule, channel, multi-agent, permissions.tools
ok   drill  on my-runtime            blocked (Needs agents; My Runtime cannot keep an agent.)
ok   drill  case without schedule    blocked (Needs agents; My Runtime cannot keep an agent.)
ok   drill  case without multi-agent blocked (Needs agents; My Runtime cannot keep an agent.)
ok   threads lint threads-lead        passes alta lint
ok   threads lint threads-member      passes alta lint
ok   threads thread.open              narrowed: left out of the map (the agent answers threads, it opens none)
ok   threads thread.read              narrowed: left out of the map (the agent answers threads, it opens none)
ok   -      adapter                  skipped: its code runs only with the sandbox on (ALTA_SANDBOX=1, a temporary ALTA_USER_HOME, the fakes on ALTA_BIN_PATH)
conformant: 0 failed, 20 checked
```

</template>
<template #json>

<p class="alta-api-caption">For a script</p>

```sh [Terminal]
alta runtime list --json
```

```json [Sortie]
{
  "schema": "alta.runtimes/1",
  "runtimes": [
    {
      "id": "openclaw",
      "title": {
        "en": "OpenClaw",
        "fr": "OpenClaw"
      },
      "adapter": "0.1.0",
      "runtime": ">=2026.11.0",
      "chart": "runtime-openclaw",
      "local": true,
      "hosts": {
        "platforms": [
          {
            "os": "macos"
          },
          {
            "os": "linux"
          }
        ],
        "hosted": "ok"
      },
      "capabilities": {
        "agent.persistent": "native",
        "agent.files": "native",
        "skills": "native",
        "schedule": "native",
        "channel": "native",
        "browser": "native",
        "mcp": "native",
        "multi-agent": "native",
        "permissions.tools": "native",
        "exec.allowlist": "native",
        "mind.choice": "native",
        "mind.local": "native",
        "transcription": "native",
        "voice": "native",
        "phones": "native",
        "accounts": "native"
      },
      "provides": {
        "mind": [
          "claude",
          "codex",
          "gemini",
          "antigravity",
          "local"
        ],
        "channel": [
          "telegram",
          "whatsapp",
          "slack",
          "discord",
          "inbox"
        ],
        "browser": [
          "agent-chrome",
          "vm-chromium",
          "owner-chrome"
        ]
      },
      "repairs": [
        "service.restart",
        "runtime.recover",
        "runtime.link",
        "runtime.rollback",
        "runtime.settings",
        "channel.reconnect",
        "signin.refresh",
        "automation.rerun"
      ],
      "installed": null
    },
    {
      "id": "hermes",
      "title": {
        "en": "Hermes Agent",
        "fr": "Hermes Agent"
      },
      "adapter": "0.4.0",
      "runtime": ">=1.0.8 <1.1.0",
      "chart": "runtime-hermes",
      "local": true,
      "hosts": {
        "platforms": [
          {
            "os": "macos"
          },
          {
            "os": "linux"
          }
        ],
        "hosted": "ok"
      },
      "capabilities": {
        "agent.persistent": "native",
        "agent.files": "assisted",
        "skills": "assisted",
        "schedule": "native",
        "channel": "native",
        "browser": "native",
        "mcp": "native",
        "multi-agent": "assisted",
        "permissions.tools": "assisted",
        "exec.allowlist": "none",
        "mind.choice": "native",
        "mind.local": "native",
        "transcription": "none",
        "voice": "none",
        "phones": "none",
        "accounts": "none"
      },
      "provides": {
        "mind": [
          "claude",
          "codex"
        ],
        "channel": [
          "telegram"
        ],
        "browser": [
          "agent-chrome",
          "vm-chromium"
        ]
      },
      "repairs": [
        "service.restart",
        "runtime.recover",
        "automation.rerun",
        "runtime.link"
      ],
      "installed": null
    }
  ]
}
```

</template>
</ToolTabs>

</div>
</div>

## Voir aussi

- [Runtimes](/fr/runtimes/)
- [Écrire un adaptateur](/fr/runtimes/write-an-adapter)
- [La référence alta.runtime/0.1](/fr/runtimes/reference)
