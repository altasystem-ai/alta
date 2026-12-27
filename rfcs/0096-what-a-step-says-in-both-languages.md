# RFC 0096: What a step says, in both languages

| | |
|---|---|
| State | accepted |
| Format | `alta.flow/0.1` §5.2, §5.3; `alta.run/0.1` §6 |
| Issue | none (a run read in French, its notes in English) |
| Authors | the maintainers |

## Problem

The page of a run is in the language of its reader, except what the steps say: `{"note":"5 sources, 12 mentions"}` and
the reason of a failure are one string, in the language of the script. A reader in French meets English on the line that
matters most when something fails. The run also hid facts in those strings: the block a step waits for
(`note: "block:<key>"`), the count of a pick (read back from `"3 of 10 kept"`), the step that failed (the start of the
run's `error`).

## Proposal

```
Said = { en: string, fr: string } | string
```

- `note`, `refused` and the new last line `{"error": Said}` of a script that fails are `Said`: both languages, or one
  string for words that are the same in both (a name, a path, what a program or a service answered).
- The engine's own reasons are said in both languages.
- The run's facts have their fields: `StepRun.block`, `StepRun.picked`, `Run.failedStep`. `Run.error` is only why.
- The message an agent receives asks for both languages.

## Rules

None for `alta lint`: what a step says exists only once it ran. An answer with one language alone has no note, and a
script that fails without `{"error": …}` is told by the end of its standard error, as before.

## Compatibility

A run in progress when the engine is updated and held for a block is not released by itself: it is started again.
`person.answered`, `flow.step.failed`, `flow.run.failed` and the `agent.*` events do not change: they carry the English.

## Security and privacy

Nothing new is read or sent. What a step says is shown as text, cut to the same lengths, in each language.

## How it is shown

The page of a run, the queue of decisions and the memory show the reader's language. `alta-flow` follows the language of
the terminal; `alta flow` speaks English.

## Alternatives

- Translating on the page: a page would guess, or call a model for a line that must be exact.
- Codes with parameters: every author would register codes for words only their flow says.

## Implementation and examples

`core/flows/said.ts` (`readSaid`, `saidIn`, `mapSaid`, `cutSaid`), `core/flows/run.ts`, `server/flows/doers.mjs`
(`whyFailed`), the flow elements of `packages/ui`. The flows of `examples/` and of `modules/` say both languages. The state of a memory (`alta.memory/0.2`) says the same way why a look
at a source failed (`problem`). Tests: `tests/flows-said.test.ts`, `tests/modules-said.test.ts`.
