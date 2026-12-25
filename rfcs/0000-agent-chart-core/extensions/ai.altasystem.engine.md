# `ai.altasystem.engine`

What the engine Alta OS does beyond the core. Its fields are those of `alta.chart/0.1`, unchanged: this page says which
ones there are and how they join the core, and the page of each one stays the reference.

```json
"requires": ["ai.altasystem.engine"],
"extensions": {
  "ai.altasystem.engine": {
    "flows": ["flows/orders"],
    "parts": [{ "id": "orders", "do": "flow.add", "args": { "flow": "orders" }, "undo": "auto", "last": true, "proof": [{ "type": "flow", "id": "orders" }] }]
  }
}
```

The files these fields name are in the folder `ai.altasystem.engine/` of the chart: `ai.altasystem.engine/flows/orders/flow.json`.

## Fields

| Field | What it says | Reference |
|---|---|---|
| `parts` | steps of its own, from the closed list of executors | alta-chart §11 |
| `proofs`, `repairs` | checks and repairs of its own, from the closed lists; added to those of the core | alta-chart §12, §13 |
| `signins` | the accounts the person signs in to | alta-chart §5 |
| `needs` | the kinds the core does not have: `speech`, `transcription`, `embeddings`, `rerank`, `browser`, `database`; or one that follows an answer (`from`) | alta-chart §4a |
| `requires` | the versions of the engine and of agent programs, and other charts | alta-chart §7 |
| `flows`, `events` | work in several steps, and what starts it | alta-flow, alta-event |
| `services`, `uses`, `models` | programs that stay on, those of another chart, local models | alta-chart §9 |
| `space`, `knowledge` | the place several agents share, and what they write there | alta-spaces, alta-knowledge |
| `hooks` | the points where the person adds their own | alta-chart §9 |
| `package` | the scripts of a module; Alta's own charts only | alta-chart §10 |
| `external`, `resources`, `locality`, `support` | the online services, what it takes on the machine, where it can run | alta-chart §6, §8 |
| `groups` | how the questions are put together on a screen | alta-chart §4 |
| `kind` | `module`, `system`, `runtime` or `content`; without it, worked out | alta-chart §3 |

Three fields add to an object of the core, by its id:

| Field | What it adds |
|---|---|
| `agents.<id>` | `role`, `domain`, `emoji`, `threads`, `watch`, `instance`, `engine` |
| `automations.<id>` | `edition` |
| `values.<question>` | `pattern`, `min`, `max`, `from` (an answer known already), `ideas`, `suggest`, `soon` (choices announced and not there yet, `{ <id>: text }`) |

## How the two join

The host works out the steps of the core and gives them an id. A `requires` or a `proof` of this page may name them:

| Step | Id |
|---|---|
| an agent | `agent-<agent>` |
| an automation | `auto-<automation>` |

The steps of this page come first, in their order. The agents and the automations of the core wait for them. A step with
`"last": true` comes after them instead. An id is cut at 32 characters.

An automation has the key `<chart>-<automation>` on the machine, which is what a check of this page names.

## Rights

Everything this page adds is shown before installing with the rights of the core. A script and an allowed program stay
kept for Alta's own charts.
