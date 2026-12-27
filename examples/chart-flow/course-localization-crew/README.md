# Course localization team (example chart that ships a flow)

Five agents and one flow, `course-localization`: from a script or a video to one video and one SCORM package per
language. Three agents translate, one keeps the best text, a person approves it, scripts read the source video, make the avatar, the written
course, the edit and the package, an agent checks the language, a script checks the video, the client approves.
`examples/flow/course-localization` is the same work as a flow on its own, for a runtime whose agents see images and
videos (its motion and video checks are agent steps); this chart does them with scripts, which every engine runs.

The guide that builds it step by step: https://docs.altasystem.ai/charts/guides/flow-from-claude-agents

The scripts are stubs: each writes a placeholder (`flows/course-localization/scripts/step.mjs` has the contract).
Replace them one by one with the real work.

```sh
alta lint examples/chart-flow/course-localization-crew
alta install ./examples/chart-flow/course-localization-crew --yes

# the install asks for the HeyGen key; to give it by hand instead (for the stub, any value does)
echo 'HEYGEN_API_KEY=stub' >> ~/.local/state/alta/flows/secrets.env && chmod 600 ~/.local/state/alta/flows/secrets.env

alta flow show course-localization
alta flow start course-localization languages=en,nl-be script=./script.md video=./course.mp4 scorm=./course.zip profiles=./profiles.json
alta flow status <run> --watch
alta flow answer <run> text-review@en yes
alta flow answer <run> excerpts@en --files ./clip-en.mp4
alta flow answer <run> client-review@nl-be no "the intro is cut"
```

The chart installs on a Mac with Alta OS (it requires `flows-inngest`). On Linux, or without Alta OS, the same flow
runs with Claude Code doing the agent steps and no install: see "Run it without Alta OS" in the guide.

Without `profiles`, the first step asks a person for the profile of each language (avatar, voice, address, imposed
words). [`profiles.json`](profiles.json) is a sample: one object per language id of the flow's `languages` choices,
with `avatar` and `voice` (the ids your avatar service knows), `address` (the form of address the texts use),
`variant` and `words` (the words kept exactly as written). The engine does not read it: the agents read it as given,
and `scripts/avatar.mjs` reads it to pick the avatar and the voice. Add the fields your own steps need.

## A flow that starts on a refusal

The chart ships a second flow, `refusal-review`. It names the engine's event `agent.refused` in `on`: each time an
agent of this machine refuses its work, a run starts by itself and the `editor` agent writes `analysis.md` (what was
asked, why it was refused, what to change). Installing the chart adds and approves it:

```sh
alta flow runs refusal-review          # one run per refusal
flows-inngest event list agent.refused # the refusals of this machine
```
