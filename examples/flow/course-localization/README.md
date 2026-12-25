# Localize a video course (example flow)

Ten stages, from a script or a video to one video and one SCORM package per language. Each stage is one or more steps
of `flow.json`: a **script** (`scripts/`), an **agent** (its instructions in `briefs/`) or a **person**. The steps are
linked by what they read and write; a check that says no sends the work back (`verdict.back`), and a failed call is
tried again (`retry`).

| Stage | Steps | Who |
|---|---|---|
| 1. Avatar and language | `profile` (skipped when a profiles file is given) | a person |
| 2. Sources | the inputs; `transcribe` when there is no script | script |
| 3. Texts and translations | `translate-a`, `-b`, `-c`, `pick`, `text-review` | three agents, an agent, a person |
| 4. Gestures and effects | `motion` | agent (vision) |
| 5. Avatar | `avatar` | script, HeyGen (three calls at once at most: the service's `limit`) |
| 6. Film excerpts | `excerpts` (screen recordings of a few seconds) | a person gives the files |
| 7. Written course | `course` | script |
| 8. Editing | `edit` | script |
| 9. Checks | `check-language` (back to `pick`), `check-video` (back to `edit`) | agents |
| 10. Delivery | `client-review` (back to `edit`), `package` | a person, script |

The scripts are stubs: each writes a placeholder. Replace them one by one; `scripts/step.mjs` has the contract.
To see a retry or a failure without the real work: `FLOW_STUB_FAIL=avatar` (the first try of `avatar` fails, its
retry passes), `FLOW_STUB_FAIL=avatar:always` (the run fails at `avatar`).

```sh
alta-flow check examples/flow/course-localization
alta-flow approve examples/flow/course-localization      # again after every change to the folder
alta-flow start examples/flow/course-localization languages=en,nl-be video=cours.mp4 scorm=cours.zip
alta-flow status <run>
alta-flow answer <run> text-review@en yes
alta-flow answer <run> client-review@nl-be no "the intro is cut"
```

`start` needs two things on the machine:

- **An agent runtime whose agents see images** (`motion` and `check-video` use the tool `media.see`). Without a
  runtime, `start` answers `no agent runtime on this machine`; with Claude Code (`ALTA_FLOW_AGENTS=claude`) it
  refuses these two steps. For Claude Code, take the chart
  [`course-localization-crew`](../../chart-flow/course-localization-crew/README.md), which does them with scripts.
- **The HeyGen key** of `avatar`: a line `HEYGEN_API_KEY=…` in `~/.local/state/alta/flows/secrets.env` (mode 600). For
  the stub, any value does.

Without a `profiles` file, the run first waits for the profile of each language:
`alta-flow answer <run> profile@en --text "…"`.

`alta-flow` is `node server/flows/cli.mjs`. Add `--engine inngest` to `start` to run on Inngest
(`runners/inngest/README.md`).
