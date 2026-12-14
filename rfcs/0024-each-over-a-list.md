# RFC 0024: A step per item of a list a step writes

| | |
|---|---|
| State | draft |
| Format | `alta.flow/0.1` (`steps[].each` on a name a step writes, the file `items.json`), `alta.run/0.1` (`lists`, new) |
| Issue | none (asked by the owner on 2026-12-14) |
| Authors | the maintainers |

## Problem

A step with `each` runs once per item of an input of kind `choices`: the items are known when the run starts, and
written in the flow (`languages: en, nl`). A flow whose items are found by one of its own steps cannot say it:

- a subject is given; an agent finds the twenty books to read on it; one note is written per book, then one skill
  from the notes;
- a folder is given; a script lists its recordings; each one is transcribed;
- a site is given; a step lists its pages; each page is checked.

Today the author writes one step that does every item in a row (twenty books read in one agent session: no
parallel work, no retry of one book, one failure loses all), or a script that starts twenty runs through the API
(nothing joins them).

```json
{ "id": "note", "by": "agent", "agent": "reader", "each": "books", "after": ["select"] }
```

is refused: `each names an unknown input books (flow.each)`.

## Proposal

`each` names an input of kind `choices`, or **a name an earlier step writes**. That step wrote a list: the file
`items.json` of the folder of that name.

```
Step {
  each?: <input of kind choices> | <name a step writes>
}
work/<name>/items.json:
{ "items": [ { "id": ^[a-z][a-z0-9-]{0,31}$, "title"?: string (one line, ≤ 120) } ] }     0 to 100 items, each id once
Run {
  lists?: { <name>: { id, title? }[] }     once the step that writes the name is done
}
```

- The step that writes the list is an agent's or a script's, has no `each` of its own, and comes before the steps of
  its items (in their `after`, directly or not).
- When it is done, the engine reads `items.json` and gives the items with the outcome (`Outcome.items`); `settle`
  keeps them in the run's `lists` and makes one instance per item of every step whose `each` names the list
  (`note@tao-of-health`). Before that, those steps have no instance, and a step that comes after them waits.
- A step done without the file, or with a file that is not such a list, failed: its `retry` or a round more may write
  it right.
- An empty list, and a list whose step was skipped (`when`), give no instance: what comes after goes on.
- Everything else is what `each` already means: `work/<name>@<item>/`, a step of the same `each` waits for the same
  item, a step without `each` joins them, one item that fails never stops the others, `emits` may take the item
  (`{ "from": "<the list>" }`).
- A verdict that sends the work back to the step that writes the list, or to a step before it, takes the items'
  instances away with the list: the step writes the list again and they start from the new one. A step of a list
  sends work back only to a step of the same list.
- A page shows an item by its `title`, else its id.
- An item may carry other keys (an author, a year): they are the flow's own, read by its steps, never by the engine.

### Not proposed

- No list of lists: the step that writes a list has no `each`.
- No item added to a run that goes on: the list is written once per round of its step.
- No more than 100 items: a longer piece of work is several runs.

## Rules

- `flow.each` (error), wider: `each` names neither a choices input nor a name written once, by an agent or a script
  step that comes before; or a step of a list sends work back outside its list. Fix: name a `choices` input or a name
  an earlier step writes, and send work back to a step of the same list.

## Compatibility

Additive: a flow without such an `each` is unchanged, and a run without `lists` is read as before. An older reader
refuses the flow (`each names an unknown input`), which is the right answer: it could not run it.

## Security and privacy

The ids of a list become folder names of the run: they match the pattern of a name, so no path leaves the run's
folder. A list holds at most 100 items, so a step cannot start work without bound; a paid service's `limit.atOnce`
still holds how many of its steps run at once. The flow's files are approved as before: the list is what an approved
step wrote, like any other file of the run, and nothing in it is run as code. Titles are shown as text.

## How it is shown

The graph of a flow shows the step with "Once for each of: <the title of the step that writes the list>" ("Une fois
pour chaque : …"). In a run, each item is a tab named by its title; on the graph the items are numbered, their title
in the tooltip.

## Alternatives

- A new field on the writer (`list: <name>`): one more word for what `each` already says; the validator finds the
  writer from the name.
- The list as the last line of the step's answer: an answer is cut at a few hundred characters, a list of a hundred
  titles is not; and a script already writes files.
- Do nothing: the first flow that needs it (a subject, its books, a note per book) cannot be written.

## Implementation and examples

`core/flows/flow.ts` (`listItems`, `listsOf`, the rule), `core/flows/run.ts` (`Run.lists`, `itemsOf`, `depsOf`,
`settle`, `startRun`), `server/flows/execute.mjs` (reads `items.json` for both engines), `packages/ui-core` and
`packages/ui` (the words and the title of an item), `desktop/src/flows/FlowCanvas.tsx`. Example:
`examples/flow/reading-list` (scripts only). Tests: `tests/flows.test.ts`.

## Open questions

- Whether a person may write a list (a human step that gives files, one item per file).

## Changes during comment

- **The same file as a pick's items** (RFC 0022, `ask: "pick"`, `items`): an item may also give `file`, a relative path
  of the folder, and a pick's item ids take this RFC's grammar (`^[a-z][a-z0-9-]{0,31}$`). One `items.json` can be both
  picked from and gone through; the pick keeps its own bounds (1 to 50 items, each with a title).
