# RFC 0009: Flows on the machine, run titles, who is asked, and the flows API

| | |
|---|---|
| State | draft |
| Format | `alta.flow/0.1` (`to` on a human step, the rule `flow.to`), `alta.run/0.1` (`title`), the flows home (`flows/`, `uploads/`), the API `/api/flows` and the capability `flows` |
| Issue | none (asked by the owner on 2026-12-09) |
| Authors | the maintainers |

## Problem

A person wants a classic interface to see the flows of their machine, their runs, and to act: start a run, answer a
step that waits for them, cancel a run, approve a flow's scripts after reading them. Today a flow is a folder given on
the command line, a run is named only by its id, a person's step does not say whom it asks, and nothing serves flows
or runs to a page. An interface would have to read the flows home itself, which the rule "a page never computes the
machine's state" forbids.

## Proposal

The format page [alta-flow-0.1](../docs/standards/alta-flow-0.1.md), §4, §6, §7, §9 and §12. In short:

- **The flows on the machine**: `<flows home>/flows/<id>/`, a copy of each folder the owner added. `alta-flow add
  <folder>` (replaces the flow of the same id), `alta-flow remove <id>`, `alta-flow list`; every command that takes a
  folder takes an id too (`alta-flow start <id>`). Approval stays by sha256, so a changed copy asks again. The ids
  `runs` and `uploads` are kept for the API's paths.
- **`Run.title?: string`**: a few words given at start (`--title`, or `title` in the API), one line, at most 80
  characters, shown instead of the id. `titleProblem` in `core/flows/run.ts` says why one is refused.
- **`Step.to?: Text`** on a human step: who is asked ("the client"). Shown to people only; no engine reads it.
- **The API** `/api/flows` (§12): read the flows, their files, the runs, a run's files, the people asked, the engines;
  start, answer, cancel, approve, send a file. JSON shapes are on the page. A file a page gives is a file it sent
  through `PUT /api/flows/uploads/<name>`; a file view never leaves its folder.
- **The capability `flows`** (`--allow-flows`): starting, answering, cancelling, approving and sending a file need it.
  Reading never does. In demo, every read comes from `content/demo/flows.demo.json`, built by `scripts/flows-demo.mjs`
  with the run's own functions on a fake clock, and every action is turned off.
- **Engines' own interfaces.** Timings, logs and the history of a run are shown by the engine's own interface, which
  the page embeds: `engines[].dashboard` and `RunDetail.dashboard` (Inngest: its runs, or the run itself). Alta does
  not keep a second history of attempts.

## Rules

`flow.to` (error): `to` is on a step that is not a person's, or is not a text with English. Fix: say who is asked on a
human step only, `"to": { "en": "the client", "fr": "la cliente" }`.

## Compatibility

Additive: a flow without `to` and a run without `title` stay valid; `alta.flow/0.1` and `alta.run/0.1` keep their
schema strings. A reader of an older version refuses `to` as an unknown key (`flow.unknown-key`). Nothing was
released, so no run is migrated. A retry now begins without the end time of the try before (`begin` clears `endedAt`).

## Security and privacy

- Reading is behind the server's token and exact Host and Origin checks; a PUT needs the same Origin as a POST.
- Every action is turned off unless the owner starts the server with `--allow-flows`.
- A file view takes a relative path only: no `..`, no absolute path, no dot folder, no symbolic link on the way, and it
  is opened without following a link. A run's files are served from `flow/`, `work/` and `inputs/` only.
- A path a page gives as a file input or a person's files must be a file the server stored under `uploads/`: a page
  cannot make the server copy another file of the machine into a run and read it back.
- An approval takes back the digests the page showed; a file changed meanwhile is never approved unseen.
- An upload is streamed to disk, at most 8 GB, under a random folder, `0600`; it is removed once copied into the run.

## How it is shown

The UI library's flows elements (`<alta-flow-list>`, `<alta-flow-view>`, `<alta-run-view>`, …) read the API; the
command line shows the title in `alta-flow status`. Words in English and French on the page; the API's own words
(`error`, `problems`) are for programs and logs.

## Alternatives

- **An attempt history kept in the run** (each try, its times, its log): the engines already keep it (Inngest's trace),
  and a second copy would drift. Left out; the page embeds the engine's interface.
- **Any path of the machine as a file input**: simpler for a desktop app, but the server would read any file the page
  names. Refused; the app sends the file through the upload route.
- **A page that reads the flows home itself**: refused by the rule that a page never computes the machine's state.

## Implementation and examples

`core/flows/run.ts` (`title`, `titleProblem`), `core/flows/flow.ts` (`to`, `flow.to`), the SDK (rule, schema,
descriptions), `server/flows/store.mjs` (the flows on the machine, uploads), `server/flows/cli.mjs`,
`server/flows/inngest.mjs`, `server/flows/views.mjs`, `server/routes/flows.mjs`, `server/lib/caps.mjs`,
`scripts/flows-demo.mjs` and `content/demo/flows.demo.json`; `to` in both examples; `tests/flows.test.ts`,
`tests/flows-api.test.ts`.

## Open questions

1. The local engine has no interface of its own: a page shows its runs from `RunDetail` only.
2. A run of Inngest whose start event is older than its API keeps is linked by the runs search of the last 30 days.

## Changes during comment
