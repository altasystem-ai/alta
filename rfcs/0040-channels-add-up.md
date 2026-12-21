# RFC 0040: The channels add up, one of them is the default

| | |
|---|---|
| State | accepted |
| Format | `alta.system/1` (`defaults[].kind` takes `channel`); `alta.spaces/0.1` (the `default` space's `bindings.channel` keeps the machine's default channel); routes `POST /api/system/binding/plan` and `/binding`, and `alta system bind`, take the kind `channel` |
| Issue | none (asked by the owner on 2026-12-21) |
| Authors | the maintainers |

## Problem

An owner talks to the agents from several places: Telegram, WhatsApp, Slack, Discord. The runtime (OpenClaw) carries
several channels at once, routes each message it receives to an agent, and replies on the channel the message came
from. Alta said the opposite:

- **Connecting a channel moved agents off another.** System › Channels › WhatsApp opened on "Which agents": the agents
  ticked left the channel they talked on and talked on WhatsApp instead ("an agent talks on one channel"). Connecting
  WhatsApp after Telegram took Telegram away from the main agent in every page of the app, though the runtime still
  answered there.
- **No place said where an agent writes first.** A reminder, an automation, an answer that comes later, an alert: none
  of them answers a message, so they need a channel of their own. Alta had only "the channel of each agent's need".
- **"A bot cannot create a group" was said for every channel**, while it is a limit of Telegram's bots: Slack's and
  Discord's can make channels.

What the owner wanted: "the channels are connected; Telegram, WhatsApp, Slack, Discord; I can talk on all of them. An
agent answers on the channel I wrote on, and on a default channel when it writes by itself."

## Proposal

### 1. A channel is connected for the machine, and the channels add up

Connecting a channel (its bot, its app or its link, then the owner's pairing code where the channel pairs) is done
for the machine, on the channel's own page (System › Channels › `<channel>`), with the executors `channel.connect`
and `channel.pair-approve` played alone. It binds no need and moves no agent: every agent answers on each channel
connected, and a reply goes back to the channel the message was written on. That routing is the runtime's
(alta-runtime §4); Alta does not compute it.

### 2. The default channel (`defaults[].kind: "channel"`)

The machine's default channel is where an agent writes when nobody wrote to it first. It is a row of the machine's
`defaults` (alta.system/1 §3d), of kind `channel`, beside the defaults of the kinds of account:

- `DEFAULT_KINDS` takes `channel`. A channel need that follows the default is bound to it; a need that pins its
  provider, says `reuse: "ask"`, or was picked keeps its own, with the reasons of §3d.
- The `default` space keeps it, in its `bindings.channel` (alta-spaces-0.1), for every channel: the engine's answers
  file has a word for Telegram and the local inbox only. `machineDefault("channel")` reads that binding first, then the
  owner's answer, then what is bound already. A new install's channel need follows it (`ownerSetup`, rule 4 of `bind`).
- It changes through the same plan and agreement as a default of an account (`POST /api/system/binding/plan` then
  `POST /api/system/binding`, `alta system bind channel <provider>`): the `default` space's binding is written, the
  owner's answer too when the engine has a word for the provider, then each instance that follows gets a new revision.
  A channel connected for the machine (its sign-in held when last read) counts as connected in the plan's `choices`,
  though no need is bound to it yet.

### 3. A workspace's own group

A workspace keeps its own groups (`talk`, RFC 0020 §8). They are optional: without one, every agent of the machine
answers in the direct messages of each channel connected. The runtime routes a group to an agent on Telegram only
(`channel.group`); the app offers a group on Telegram only, and says that a Telegram bot cannot create one.

## Rules

None new. `system.defaults` and `system.status` accept the kind `channel`.

## Compatibility

Additive for a reader of the document: a row of a new kind. No older data is carried over: a machine's default
channel is what its `default` space, its answers file or its bindings say, read the same way as before.

## Security and privacy

Nothing new leaves the machine. Connecting a channel stores its tokens as before (the runtime's secret store, never
argv nor a file of Alta). The pairing code is a plain argument of `channel.pair-approve`, not a secret.

## How it is shown

System › Channels › `<channel>`: the guide of the service, the channel's card, then the pairing card where the channel
pairs; one line says that the channels add up and that no agent leaves another channel. A connected channel says that
every agent answers there, whether it is the default channel, and a button "Make `<channel>` the default channel"
opens the drawer of the machine's defaults. Words in English and in French, nobody addressed.

## Alternatives

- **A list of channels per agent**: each agent's need bound to several providers. The runtime already answers on
  every channel connected; a per-agent list would say nothing it does, and would need a choice per agent.
- **The last channel used as the default** (OpenClaw's `last`): unpredictable for a reminder, which would land where
  the owner last wrote. The owner picked a fixed default.

## Implementation and examples

`core/system/defaults.ts` (`DEFAULT_KINDS`, `machineDefault`), `server/lib/charts.mjs` (`ownerSetup`),
`server/lib/releases.mjs` (`writeDefault`), `server/system/binding.mjs` (channels connected for the machine);
`desktop/src/system/channels/` (one page for the four channels, the pairing card, the default channel),
`desktop/src/spaces/SpacesPage.tsx` (the workspace's group). Tests: `tests/system-binding.test.ts`,
`tests/cli-system.test.ts`, `desktop/tests/channels.test.ts`, `tests/e2e/system-channels.spec.ts`.

## Open questions

- Channels, sources and accounts declared by provider charts (`provides`, RFC 0039) with one channel protocol for
  every runtime: the default channel is keyed by a provider id, so a channel a chart provides can be the default as a
  channel of the table can; the page of a channel then reads its guide and its cards from the chart.

- The runtime's own default destination for its automations (OpenClaw's `cron.delivery`) needs the owner's address on
  the default channel; writing it from the default channel is the next step.
- The engine's alerts (`pulse.py tell`) still go through Telegram or ntfy only.
- A workspace's group on Slack and Discord, made by the bot.

## Changes during comment
