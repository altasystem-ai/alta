# RFC 0019: What a catalog shows before a chart is added: previews, a voice and a transcription, and charts to come

| | |
|---|---|
| State | accepted |
| Format | `alta.chart/0.1` (`previews`, `status: "soon"`, the need kinds `speech` and `transcription`). All optional |
| Issue | none (asked by the owner on 2026-12-14) |
| Authors | the maintainers |

## Problem

Alta OS gets a page of charts: what the agent can do next, and a drawer that adds one the way the setup installs the
agent (RFC 0018): the questions first, one list, one agreement, then the install. Three things that page must show
could not be said in a chart:

1. **What the chart makes.** The briefs are a page on a tablet and a short spoken version. A person who picks "reMarkable"
   or "iPad", or a voice, wants to see the page and hear the voice before adding it. A chart only had its `icon`.
2. **A voice and a transcription as needs.** The briefs read their text aloud and `local-transcription` turns voice
   notes into text, on this machine or online. Both are the same question as the memory's embeddings (RFC 0005): which
   provider, recommended by the machine, the one it cannot carry greyed with what is missing. A chart could only name
   `local-voice` in `requires.charts`, with no online choice and no greying.
3. **A chart that is coming.** Slack and Notion are announced. A catalog could list only charts that install.

## Proposal

### `previews`

```
previews?: Preview[]                1 to 6
Preview {
  file: path                        a file of the chart: .png or .webp (512 KB at most), .opus or .mp3 (1 MB, about 30 s)
  caption: Text                     what it shows
  when?: When                       the condition of a value or a need (section 4, "Conditions on a value")
}
```

`modules/briefing` shows the morning page for the reMarkable while `delivery-target` is `remarkable`, the PDF for the
iPad while it is `ipad`, and a few seconds of the voice while the need `speech` is bound to `qwen3-tts`:

```json
"previews": [
  { "file": "previews/morning-remarkable.png", "caption": { "en": "The morning brief, as it reaches the reMarkable.", "fr": "Le point du matin, tel qu'il arrive sur la reMarkable." }, "when": { "value": "delivery-target", "is": ["remarkable"] } },
  { "file": "previews/voice-local.opus", "caption": { "en": "The spoken brief, with the voice on this Mac.", "fr": "Le point parlé, avec la voix de ce Mac." }, "when": { "need": "speech", "is": ["qwen3-tts"] } }
]
```

A preview without `when` is always shown. A chart without previews is shown with what it does through the day (its
`automations` and their `schedule`) and what it takes of the machine (`resources`).

### The need kinds `speech` and `transcription`

Two kinds join `NEED_KINDS`, with their providers in the closed table:

| Provider | Kind | Local | Service | Sign-in | Proof | Repairs |
|---|---|---|---|---|---|---|
| `qwen3-tts` | speech | yes; 16 GB of memory, 4 GB of disk | none | none | `service { url: http://127.0.0.1:8797/ }` | none |
| `openai-speech` | speech | no | OpenAI API, paid, `prompts` | `signin.cli` openai, flow `secret` | `signin { tool: openai }` | `signin.again` |
| `whisper` | transcription | yes; about 600 MB of disk | none | none | `transcription { local: true }` | none |
| `openai-transcription` | transcription | no | OpenAI API, paid, `audio` | `signin.cli` openai, flow `secret` | `signin { tool: openai }` | `signin.again` |

Neither kind has features yet. A provider's id is unique across kinds, so the OpenAI rows are `openai-speech` and
`openai-transcription` (`openai` stays the embeddings row). `bind` is unchanged: `"prefer": ["qwen3-tts",
"openai-speech"]` recommends the voice on the machine where it fits, and on a Mac of 8 GB keeps it in the question,
greyed with "needs 16 GB of memory" (RFC 0018).

### An optional need, ticked

A voice is optional for most charts, and rule 2 of `bind` keeps an optional need from asking for a connection by
itself: on that Mac of 8 GB with no OpenAI key, the voice would simply vanish. So an optional need left out because
none of its providers is connected is still asked, unticked: "Not used" first and recommended, then its providers.
The owner who ticks it picks one (rule 0), and that provider's connection then comes as for any pick. Every optional
need offers "Not used" (`none`, kept in the release's `bindings`): picked, the need is left out whatever is connected,
and `alta-hook need` prints nothing for it.

### `status: "soon"`

```
status?: "ready" | "draft" | "soon"
```

A chart that is `soon` is announced: listed with its title, summary and icon, never installable. The server refuses it
at install (condition reason `Soon`, "Announced: not ready yet." / « Annoncé : pas encore prêt. »). A `draft` is refused
the same way (reason `Draft`), as the format already said.

A chart that is `soon` is only its card: `capabilities`, `parts` and `proofs` are not required (nor the parts a kind
asks for) until its first ready version. Alta OS keeps its announced charts in the `announced/` folder of the
repository, apart from the modules the engine installs.

## Rules

| Id | Level | Says |
|---|---|---|
| `chart.previews` | error | `previews` is empty or holds more than 6; a file that is not a .png, .webp, .opus or .mp3 of the chart folder, leaves it, is missing, or is too large |
| `chart.texts` | error | a preview's caption without its English or its French |
| `chart.when` | error | a preview's `when` names an unknown value, a choice it does not have, or an unknown need |
| `chart.soon` | error | a chart that is `soon` has no `icon` |
| `chart.status` | error | `status` is not `ready`, `draft` or `soon` |

## Compatibility

Every field is optional: a chart without them stays valid. Validators refuse unknown keys and unknown kinds, so a chart
that uses them needs a reader of this version. No older reader is supported (the project's rule while it is built).

## Security and privacy

- A preview is a file of the chart, shown or played by the interface, never run, like `icon`: no SVG (it can carry
  script), no address (the catalog would call a host for the person). Its size is bounded.
- What a provider sends online is said by its row: the text to read for `openai-speech`, the recording for
  `openai-transcription`. The consent step shows it as for any need.
- A chart that is `soon` installs nothing and asks for nothing.

## How it is shown

The catalog shows a chart's first preview that holds, beside the question being answered; it changes with the answer.
A sound has a play button. A chart that is `soon` has a dashed card with "Soon" / « Bientôt ». A provider the machine
cannot carry stays visible, greyed, with what is missing ("Needs 16 GB of memory; this Mac has 8" / « Demande 16 Go de
mémoire vive ; ce Mac en a 8 »).

## Alternatives

- Screenshots on a website. The catalog of a machine would show nothing offline, and a community chart would depend on
  a host of its own.
- An `audio` field apart from `previews`. One list with `when` covers a page that depends on a choice and a voice that
  depends on a provider.
- `local-voice` and `local-transcription` in `requires.charts`, with no online choice. A Mac of 8 GB could not add the
  spoken brief at all.
- Leaving announced charts out of the catalog. A person would not know they are coming.

## Implementation and examples

`core/charts/chart.ts` (`previews`, `status`, `chart.previews`, `chart.soon`), `core/charts/needs.ts` (the kinds and
their providers), `core/charts/plan.ts` (`installability`: `Draft`, `Soon`), the schema and rules of the SDK, the format
page (`docs/standards/alta-chart-extensions-0.2.md` §3 and §4a). Tests: `tests/rfc-0019.test.ts`.

## Open questions

- A preview of a community chart is a file of its folder: whether a catalog should cap its total size.

## Changes during comment
