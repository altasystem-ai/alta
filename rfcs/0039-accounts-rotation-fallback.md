# RFC 0039: Several accounts per provider, an agent's fallback, providers a chart declares

| | |
|---|---|
| State | draft |
| Format | `alta.index/0.1` (a row's `provides`, new); `alta.system/1` (`connections[].accounts`, `connections[].rotation`, new); `alta.chart/0.1` (a need's `fallback`, new; a connector's `provides`, new; the table of providers no longer closed); `alta.runtime/0.1` (capability `accounts`, verbs `account.add`, `account.order`, `account.remove`, new); the closed lists of executors (`account.add`, `account.order`, `account.remove`, `runtime.plugin`, new) |
| Issue | none (asked by the owner on 2026-12-21) |
| Authors | the maintainers |

## Problem

Three things the owner cannot do, and one an author cannot do:

- **One account per provider.** A connection is a provider (`provider/claude`), and the standard says "one account of
  each per machine" ([alta-chart-0.1](../docs/standards/alta-chart-0.1.md) §4a). An owner with two Claude
  subscriptions (their own and a team's) cannot give both to the agents, and an agent stops when the one account
  reaches its limit.
- **No order between accounts.** Even where the runtime keeps several logins, nothing says which one is used first,
  what happens at a limit, or when the first comes back.
- **No fallback chosen by the agent.** When every account of the provider is at its limit, an agent either fails or
  is moved, by a machine-wide default, to another provider. Some agents would rather wait and try again with the model
  they were written for than do the task with another model.
- **A provider is a row of the engine.** Adding an AI or a channel means changing `PROVIDERS` in `core/charts/needs.ts`
  and the runtime adapter. (A chart can already pin one model, `model: "anthropic/claude-sonnet-4-6"`, but only of a
  provider of the table.) A source is already open (a connector chart, §3c); an AI is not. The engine is meant to be
  extended by people who do not change it.

The page this RFC serves: System › Accounts lists each provider with its accounts in order (the one in use, the next,
the last), "Add another Claude account", and a Rotation drawer. An agent's own page says its model and, under it,
"If Claude cannot answer": wait and try again (the default), or use another model meanwhile.

## Proposal

### 1. The accounts of a provider (`alta.system/1` §3b)

A connection of a provider with sign-ins (`kind: "account"`, and a `channel` whose provider allows more than one)
lists its accounts, in their order of use.

```
connections[]: {
  ...
  accounts?: [ Account ]                    an account connection only; 1 to 8 (MAX_ACCOUNTS); in order of use
  rotation?: Rotation                       with accounts only
}
Account = {
  id: "<provider id>/<name>"                the runtime's own login: for OpenClaw its auth profile (`anthropic:default`, `openai:<address>`); kept when the order changes
  who: Text                                 the account as its provider names it (an address, "Key ••••7Q2"); never a token, never a whole key
  plan?: Text                               as the provider reports it ("Max", "Pro", "Billed by use")
  state: "in-use" | "ready" | "limited" | "signed-out"
  until?: <ISO date>                        limited only: when its limit resets, when the provider says it
  usage?: [ { window: "5h" | "day" | "week" | "month", used: 0..1, resets?: <ISO date> } ]   shown only, where the provider reports it; never decides a switch
  signin: Signin                            its own sign-in (RFC 0038), renewable alone
}
Rotation = {
  back: "reset" | "full"                    when the first account comes back: as soon as its limit resets (default), or only when the one in use is limited
}
```

- **At the limit, by default.** The account in use stays in use until its provider refuses a request for a limit (a
  rate limit, a quota, a plan's window). The runtime then continues the same turn on the next `ready` account, from
  the transcript as it was, with what was already done (for OpenClaw: auth-profile rotation, then bounded recovery).
  The task is not lost and nothing is asked of the owner.
- **`back`.** `reset`: the first account is used again as soon as its limit resets (the best plan whenever it can be).
  `full`: the one in use stays until it is limited (fewer switches in a long task).
- **When every account is limited**, the agent's own fallback decides (section 2). The machine has no rule of its
  own for that.
- **Who writes it.** The order is the owner's, kept in the machine's accounts file
  (`~/.config/alta/accounts.json`, `alta.accounts/0.1`: `{ "<provider>": { "order": [ids], "back": … } }`).
  The server builds `accounts` from that file, the runtime's logins and their last readings; a page never computes a
  state or a share.

### 2. An agent's fallback (`alta.chart/0.1` §4a)

```
Need {
  ...
  fallback?: "wait" | string[]              a mind only: what the agent does when every account of its provider is limited or the provider fails
}
```

- **`"wait"` (the default).** The task waits for the first account to reset (its `until`), then runs again with the
  same provider. A flow's step that waits is shown as waiting, with the time.
- **A list of providers.** Each a provider of the kind, inside `accept`, never the one the need is bound to, at most 3
  (`chart.need-fallback`). They are tried in order, for the current turn only; the agent goes back to its own provider
  as soon as an account resets.
- **The owner's word wins.** A chart's `fallback` is its default. The owner changes it for one agent on that agent's
  page; the choice is kept in the release's bindings (`bindings.fallback.<need>`), like the provider itself. A
  provider the owner picks there must be connected; one that is not is offered with "Connect" first.
- **A pinned need** (`model`) may say `fallback`; it then names providers whose model of the same tier is used.

### 3. A provider a chart declares (`alta.chart/0.1` §3c)

The table of providers stops being closed. A connector chart may declare providers of any kind (a mind, a channel,
embeddings, a voice, a transcription), with the same behaviour as a row of the table: a row in Accounts or Channels,
sign-ins, several accounts, a proof, repairs, a need that names it. The engine's own providers become the first such
charts, shipped with it.

```
provides?: [ {
  id: ^[a-z][a-z0-9-]{1,31}$                unique on the machine
  kind: "mind" | "channel" | "embeddings" | "speech" | "transcription"
  title: Text
  how: {
    api?: { protocol: "openai" | "alta-channel/0.1", base: "https://…" | "http://127.0.0.1:<port>" }   every runtime
    program?: <an install step of the chart>  the program that serves `api` on the machine, when it is not online
    <runtime id>?: { plugin: "<package>" }    optional: a runtime's own plugin, preferred on that runtime
  }
  models?: { tiers?: { light?, mid?, strong?, strongest?: string }, ids?: string[] }   a mind: what `tier` and `model` resolve to
  features?: string[]                       within the kind's closed list
  directions?: ("talk" | "read")[]          a channel only
  service: { name: Text, hosts: string[], paid: boolean, data: ("prompts" | "files" | "messages" | "audio")[] }
  signin: { flow: "secret" | "link-code" | "device-code" | "qr" }
} ]
```

- **No runtime is named by the declaration.** Its kind, service, sign-in and models are the same whatever runs the
  agents; only `how` says how a runtime reaches it.
- **A standard protocol first** (`how.api`), served by every runtime adapter, written once per adapter:
  `openai` (an OpenAI-compatible API: a mind, embeddings) and `alta-channel/0.1` (a channel: receive a message, send
  one, over local HTTP; its own page in `docs/standards/`, by its own RFC). The endpoint is online (a key, nothing
  installed) or served by a program the chart installs (`how.program`, an install step with its plan card, any
  language). The program runs as any installed program, under the owner's agreement; Alta runs none of its code,
  nor does it come from the chart's file.
- **A runtime's own plugin, optionally** (`how.<runtime>.plugin`): for OpenClaw a provider or channel plugin
  (`openclaw plugins install <package>`), installed by the executor `runtime.plugin` (capability `install`, its plan
  card names the package and its version). It is used on that runtime instead of `api`; another runtime uses `api`.
- **Neither for this runtime**: the provider is listed greyed, "Not available with this runtime" / « Pas
  disponible avec ce runtime », never bound (the degradation of `alta-runtime-0.1` §5.3).
- **A need that names a provider brings the chart that provides it.** A need names a declared provider like any
  other, in `accept`, `prefer`, `default`, `fallback` or `model` (`"<provider>/<model>"`); the author writes no
  `requires.charts` for it. At install, a provider that no chart of the machine provides is looked up in the store's
  index (`alta.index/0.1`: each row lists the ids its chart `provides`), and the chart that provides it is added to
  the plan as a dependency, under the same agreement: "It needs Antigravity, provided by the chart Antigravity" /
  « Il a besoin d'Antigravity, fourni par le chart Antigravity ». A broad need (`mind: {}`) brings nothing: the owner
  picks among what the machine has.
- **One chart per provider id in the store.** An id is unique in the index (`index.provides-unique`), so the lookup
  is never ambiguous and no chart can stand in for another's provider.
- **A provider no chart provides** is said at once, before any step runs: "Antigravity is provided by no chart of the
  store" / « Antigravity n'est fourni par aucun chart du store ».

### 4. The runtime (`alta.runtime/0.1`)

A new capability `accounts` (closed list, §2.1) and three verbs, each an executor with its plan card:

| Verb | Does | OpenClaw |
|---|---|---|
| `account.add { provider }` | signs one more account in | `models auth login --provider <p> --profile-id <p>:<name>` without `--set-default`: a new auth profile beside the others (a second Claude subscription: `models auth setup-token --provider anthropic`, since the `cli` method reuses the one Claude Code sign-in of the Mac) |
| `account.order { provider, order }` | writes the order of use | `models auth order set --provider <p> <profiles…>` |
| `account.remove { provider, account }` | signs one account out and drops it | `models auth logout <profileId> --yes` |

The readings: `models auth list --json` (the profiles, their cooldowns and blocks: `state`, `until`; no secret is
printed) and `models status --json` (the usage windows of the providers that report them: `usage`). A runtime
without `accounts` keeps one account per provider; Accounts then shows no "Add another".

## Rules

- `chart.need-fallback` (error): `fallback` on a need that is not a mind; a provider outside the kind or outside
  `accept`; the bound provider itself; more than 3; a provider twice. Fix: "Keep `wait`, or name up to three other
  providers of the kind."
- `chart.provides` (error): an unknown key; an id already declared on the machine; a kind outside the list; a `base`
  that is not https (or `http://127.0.0.1` with `how.program`) or whose host is not in `service.hosts`; a protocol
  that does not serve the kind; a `how` with neither `api` nor a runtime's plugin;
  `directions` on a kind other than a channel; `provides` on a chart that is not a connector.
- `index.provides-unique` (error, the store's index): two charts that provide the same id.
- `chart.need-provider-unknown` (warning at lint, error at install): a need names a provider that neither the table,
  a chart of the machine nor the store's index provides.

## Compatibility

Additive. A chart without `fallback` waits, which is what a failed request already led to. A machine with one
account per provider shows one account. A chart that uses `fallback` or `provides` sets `requires.alta` to the version
that reads them. `provides` widens what a chart reaches (new hosts, a key): the consent step shows its service as for
a provider of the table, and an upgrade that adds or changes it asks again.

## Security and privacy

- A declared provider sends the agents' prompts to the hosts it names. The consent step names the service and its
  hosts, says it comes from a community chart, and marks it like any paid online service. A community chart's
  provider is never bound without a question (never rule 3 or 4 of §4a).
- A key follows RFC 0038: page to server to the runtime's store, never read back, never in a file of the chart.
- `who` may hold an address: it is shown on the owner's own pages only, never sent anywhere, never in logs.

## How it is shown

Accounts: one provider at a time, its accounts in order ("In use", "Next", "Limited until 14:00"), drag to reorder,
"Add another Claude account" / « Ajouter un autre compte Claude ». Rotation drawer: "Switch to the next: at the limit"
/ « Passer au suivant : à la limite », "Come back to the first: as soon as its limit resets" / « Revenir au premier : dès que sa limite se
recharge ». An agent's page: "If Claude cannot answer" / « Si Claude ne peut pas répondre », "Wait and try again" /
« Attendre et réessayer », "Use ChatGPT meanwhile" / « Utiliser ChatGPT en attendant ».

## Alternatives

- **Switching before the limit** (at 95 % of a window, or keeping a margin for the owner's own use). Nothing is gained
  for the task in progress (the runtime continues it on the next account), and it needs a reading of the usage that
  some subscriptions do not give. The same as OpenClaw: at the limit only.
- **A machine-wide fallback** ("when Claude is full, use ChatGPT"). Refused: the agent knows whether another model can
  do its work.
- **Providers as Alta code plugins.** Refused: nothing from a file is run as code by Alta.
- **Runtime plugins only.** Refused: a provider would exist for one runtime only (an OpenClaw plugin means nothing to
  Hermes). They stay an option beside the standard protocol.

## Implementation and examples

`core/charts/needs.ts` (`fallback`, `provides`, the declared providers beside `PROVIDERS`), `core/system/connections.ts`
(`accounts`, `rotation`), the providers of the table moved into charts shipped with the engine, `core/system/accounts.ts` (the accounts file), the runtime adapter `openclaw` (the three
verbs, `agents.list[].model.fallbacks` from the bindings), the SDK rules, the schemas, `desktop/src/system/` (Accounts
and the agent's page). Examples: `examples/chart-openai-compatible` (a provider declared by a chart, data only), `examples/chart-channel-program` (a channel served by a program over `alta-channel/0.1`), a need with
`fallback` in `examples/chart-agent`.

## Open questions

- Which providers report their usage for the gauges: ChatGPT subscriptions through the runtime's quota windows;
  Claude subscriptions are not known to report it to a third program (no gauge then, only "Limited until").
- Whether the order is per machine (this RFC) or per agent (OpenClaw allows both).
- `alta-channel/0.1`: its messages, files, buttons and pairing, in its own RFC; and how each adapter serves it
  (OpenClaw: one plugin of Alta's that speaks it; Hermes: its own adapter).
- Channels with several accounts (several Telegram bots, a default one): the same `accounts`, studied with the
  Channels page.

## Changes during comment
