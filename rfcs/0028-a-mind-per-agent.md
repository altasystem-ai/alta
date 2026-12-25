# RFC 0028: A mind per agent: its tier, Gemini, and the model each agent is given

| | |
|---|---|
| State | accepted |
| Format | `alta.chart/0.1` (a mind need's `tier`, new; the provider `gemini`, new; the providers' `tiers`, new); `alta.runtime/0.1` (`bind { kind: "mind", primary }`, `RenderInput.model` from a need); the check `model { mind, primary }`; the sign-in tool `gemini` |
| Issue | none (asked by the owner on 2026-12-14) |
| Authors | the maintainers |

## Problem

A chart gives each of its agents of the runtime its own mind: the format already lets an author write several mind
needs (`mind-fast`, `mind-deep`, alta-chart-0.1 §4a) and point each agent at one (`"model": "need:mind-deep"`),
and the owner already changes each need's provider on the consent step. Four things stop it from working:

1. **The agent is never given the mind.** `agent.render` receives a model only from a pinned `{ id }` or a `{ from:
   "$value" }` (`server/runtimes/render-input.mjs`, `modelOf`). An agent that names a need is rendered with no
   model, so every agent of the chart thinks with the runtime's default, whatever the owner chose for it.
2. **Each mind replaces the last one.** The generated part `bind-need-<id>` runs `runtime.bind { kind: "mind" }`,
   which sets the runtime's default model (`openclaw models auth login … --set-default`). A chart with a Claude need
   and a ChatGPT need leaves the runtime on whichever was bound last, and the `model` check of the first need fails.
3. **A need says which provider, never how strong a model.** An agent that writes and an agent that checks its
   work, or an agent that sorts messages and one that weighs a decision, do not need the same model: a light one for
   mechanical tasks, a mid one for volume, a strong one for everyday work, the strongest to advise. A chart can only
   say it with `model`, which pins one provider's model and takes the choice of provider away from the owner.
4. **Gemini is not a mind.** The runtime the engine installs thinks with Gemini (OpenClaw's provider `google`, with a
   Gemini API key: `docs/providers/google.md` of OpenClaw 2026.12), but `PROVIDERS` has `claude`, `codex` and `local`
   only, so no need can be bound to it.

The file the owner wanted: a team chart whose writer thinks with ChatGPT on a mid model and whose editor thinks with
Gemini or Claude on a strong one, the provider of each chosen at install, and a technical lead (`modules/cto`) on a
strong model of the provider the owner picks.

```json
"needs": {
  "mind-writer": { "tier": "mid", "prefer": ["codex", "claude", "gemini"] },
  "mind-editor": { "tier": "strong" }
},
"agents": [
  { "id": "writer", "model": "need:mind-writer", … },
  { "id": "editor", "model": "need:mind-editor", … }
]
```

This RFC concerns the agents of the runtime only. A development team installed in a project's repository keeps the
model of each of its agents in its own files and moves them between tiers itself: it is RFC 0029's (projects and
kits), which takes the provider `gemini` from here.

## Proposal

### 1. A mind need's tier

```
Need {
  …
  tier?: "light" | "mid" | "strong" | "strongest"    a mind only; excludes `model`; default "strong"
}
```

The tier says how strong a model the agent needs, never which one. The agent is given the model of that tier of the
provider the need is bound to (section 2). The closed list (`MIND_TIERS`, `core/charts/needs.ts`) means:

| Tier | For | English | French |
|---|---|---|---|
| `light` | mechanical tasks: formats, names, checklists | a light model | un modèle léger |
| `mid` | well-scoped tasks, volume | a mid model | un modèle moyen |
| `strong` | everyday work, reviews, orchestration | a strong model | un modèle fort |
| `strongest` | the hardest problems, advice to the other agents | the strongest model | le modèle le plus fort |

A need with `model` keeps its pinned model (and its provider); a need with neither takes `strong`.

### 2. The tiers of a provider

Each mind provider of the closed table gains `tiers: { light, mid, strong, strongest }`: a model reference of the
engine's naming (`provider/model`, the naming of a need's `model`), kept in code with the date it was read. A tier
change is a change of the engine, released like any other; a chart never names one.

| Provider | light | mid | strong | strongest |
|---|---|---|---|---|
| `claude` | `anthropic/claude-haiku-5-5` | `anthropic/claude-sonnet-5-5` | `anthropic/claude-opus-5-5` | `anthropic/claude-fable-5-2` |
| `codex` | `openai/gpt-6-luna` | `openai/gpt-6-astra` | `openai/gpt-6.1-sol` | `openai/gpt-6.2-sol` |
| `gemini` | `google/gemini-3.5-flash-lite` | `google/gemini-3.8-flash` | `google/gemini-4-argon` | `google/gemini-4-argon` |
| `local` | none: a model on the machine is one model (the engine's part `mind` picks it by the machine's memory); every tier is that model |

Read on 2026-12-14 from Anthropic's model list and OpenClaw's provider pages (`docs/providers/openai/models.md`,
`docs/providers/google.md`). Which OpenAI models a ChatGPT subscription exposes depends on the account; the model
check (section 4) says so when a tier is not offered.

### 3. Gemini

A new row of `PROVIDERS`, after `codex`:

| Provider | Kind | Local | Features | Service (hosts, account, data) | Sign-ins | Proof | Repairs |
|---|---|---|---|---|---|---|---|
| `gemini` | mind | no | tools, vision, long-context, json | Gemini API (`generativelanguage.googleapis.com`, `aistudio.google.com`), paid, prompts | `signin.cli` gemini, flow `secret` (a Gemini API key); then bound into the runtime | `signin { tool: gemini }` | `signin.again` |

Its `models` prefix is `google` (a pinned `google/…` model is `gemini`), its phrase "the Gemini API" / « l'API
Gemini ».

The sign-in tool `gemini` (`SIGNIN_TOOLS`): program `alta-mind-key`, page `https://aistudio.google.com/apikey`, one
flow, `secret`: `alta-mind-key set gemini` reads the key on its standard input and writes it where the runtime reads a
provider key, the runtime's own secret store: for OpenClaw the line `GEMINI_API_KEY=` of `~/.openclaw/.env` (mode
600, OpenClaw's documented place for the key of a Gateway that runs as a service), replacing a line already there and
leaving every other line as it is. `alta-mind-key status gemini` exits 0 when the line is there; it never prints or
reads the key back. The key follows the rules of every secret: typed in a password field, sent only to the owner's
own server, never in argv, a log, a URL, a release or the run journal.

### 4. Several minds in one runtime

Only the system chart chooses what the runtime thinks with by default; every other chart gives each of its agents
its own model (section 5). So the verb gains a field:

```
bind { kind: "mind", provider, primary?: boolean }      default false
```

- `primary: true`: as before, the runtime's default model becomes the provider's (its `strong` tier, or the model of
  the machine). Only the generated part of a **system** chart's mind need passes it.
- `primary: false`: the runtime can think with the provider, its default model unchanged. For OpenClaw: `claude`
  `openclaw models auth login --provider anthropic --method cli` (no `--set-default`), `codex` the same with
  `--provider openai`, `gemini` a restart of the Gateway so it reads the key, `local` the model downloaded when
  missing.

The proof of the generated part follows: `model { mind: "need:<id>", primary?: boolean }` (default false). With
`primary: true` it reads, as before, that the runtime's default model thinks with the provider; without it, that the
runtime has a sign-in for the provider (a route or a profile for `anthropic` and `openai`, the key for `google`, a
local provider serving for `local`). Like every check it is read only and never returns a model name, a profile, an
account or a key.

### 5. The model each agent is given

`RenderInput.model` (alta-runtime-0.1 §3) is now resolved for every form of `agents[].model`:

| `agents[].model` | `RenderInput.model` |
|---|---|
| `{ "id": "provider/model" }` | that id |
| `{ "from": "$value" }` | the value, when set |
| `"need:<id>"`, the need pinned with `model` | the need's `model` |
| `"need:<id>"`, bound to `claude`, `codex` or `gemini` | the bound provider's `tiers[<the need's tier, else "strong">]` |
| `"need:<id>"`, bound to `local` | `ollama/<the model of the machine>` (the rule of the engine's part `mind`) |
| `"need:<id>"`, not bound (an optional need left out) | absent: the runtime's default |
| `{ "decision": … }` | absent, as before |

The bindings are the release's (`bindings: { <need id>: <provider id> }`, alta-chart §14), so a change of provider on
the chart's page reaches the agent at its next render, without a new install.

### 6. How it is shown

The consent step's line of a mind need names the tier after the provider: "Thinking with the Claude subscription, a
strong model" / « Réflexion avec l'abonnement Claude, un modèle fort ». "Change" still picks the provider; the tier is the
chart's. A chart's page lists, per agent, the provider its need is bound to.

## Rules

| Rule | Level | Says | Fix |
|---|---|---|---|
| `chart.need-tier` | error | `tier` on a need that is not a mind, a tier outside the list, or `tier` with `model` | remove `tier`, or `model` |

`chart.need-pin` accepts a `google/…` model (the provider `gemini`). The runtime's own default mind, the one the system chart `alta-os` binds through the
engine's install (`setup.alta-apply --model local|claude|codex`), stays `claude`, `codex` or `local` in this version:
`alta-os`'s mind need writes `"accept": ["claude", "codex", "local"]`; `gemini` is a mind for the agents of the other
charts. Two mind needs or more still ask the runtime's
capability `mind.choice` (alta-runtime-0.1 §5).

## Compatibility

Not additive and not kept for older files: an agent that names a mind need was rendered with no model and is now
rendered with its provider's `strong` model. A non-system chart's mind no longer changes the runtime's default. A
chart that uses `tier` or `gemini` sets `requires.alta` to this version.

## Security and privacy

- A chart cannot name a model of a provider the owner did not bind, nor make the engine call a provider: the need's
  binding stays the owner's choice, on the consent step.
- The Gemini key is a secret of the rules above; the engine never reads it back. A chart never sees it.
- `gemini` sends prompts to Google: its service row puts it in the chart's external services and locality like
  `claude` and `codex` (§8, "External services and locality").

## Alternatives

- **An owner's value per agent with the model id** (`{ "from": "$writer-model" }`). It works today, but the owner
  types a model id, no sign-in is generated for its provider, and nothing proves it.
- **The tier as an owner's choice.** Left for later: the chart knows what each role needs; the owner changes who.
- **Gemini through the Gemini CLI.** OpenClaw no longer sets up a Gemini CLI sign-in (its page above), and Google
  ended the consumer "Login with Google" of the Gemini CLI on 2026-06-18. A key is the one way that lasts.

## Implementation and examples

`core/charts/needs.ts` (`MIND_TIERS`, `tier`, `tiers`, the row `gemini`, the tier's words), `core/runs/signin.ts`
(the tool `gemini`), `core/charts/bindings.ts` (`primary` on a system chart's bind part and its proof), the SDK's rule,
fix and errors anchor, the JSON schema, `docs/standards/alta-chart-extensions-0.2.md` §4a and §9,
`docs/standards/alta-runtime-0.1.md` §3; `server/runtimes/render-input.mjs` (section 5); the OpenClaw adapter's
`exec/mind-bind.mjs` and `checks/model.mjs`; the program `engine/scripts/brain/alta-mind-key` and its fake. The chart
`modules/cto` is the example: a technical lead whose mind need asks for the tier `strong`; `tests/rfc-0028.test.ts`
and `tests/mind-per-agent.test.ts` cover a team with two minds.

## Open questions

- A development team per project, and the model of each of its agents: RFC 0029 (kits), not this RFC.
- An owner's choice of tier per agent, and a check that the account offers the tier's model.

## Changes during comment
