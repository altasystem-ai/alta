---
title: Port a flow built with Claude agents
type: guide
description: "Turn subagents and the script that chains them into a chart that ships a flow: each subagent becomes an agent, each call a step, run with alta flow."
---

# Port a flow built with Claude agents

By the end of this page, work that already runs with Claude agents is a **chart that ships a flow**: the chart passes `alta lint`, installs, and its runs are started and followed with `alta flow`.

The starting point is a few subagents (`.claude/agents/*.md`), and a script or a command that calls them in order, waits for a person here and there, and starts again when a check says no. The work stays the same; what changes is who keeps it going: the flows engine (Inngest, on the machine) runs each step, tries a failed call again, waits days for a person without holding a process, and shows every run.

The complete example is in the repository, under `examples/chart-flow/course-localization-crew/`: five agents and the flow that takes a video course to other languages. It passes `alta lint`, installs with `alta install`, and its scripts are stubs to replace one by one.

<Prereqs time="45 minutes">

- A Mac with Alta OS and its Setup done up to **The flows engine**: [Install Alta OS](/start/alta-os). `alta status` then lists `alta-os` and `flows-inngest`. On Linux, or without Alta OS: [Run it without Alta OS](#run-it-without-alta-os).
- The `alta` command: [Install the CLI](/start/install).
- The [Quickstart](/start/quickstart) for `alta chart new` and `alta lint`, and [Install a chart on a Mac](/start/first-install) for `alta install`.

</Prereqs>

## What becomes what

| With Claude agents | In the chart | Where |
| --- | --- | --- |
| A subagent, `.claude/agents/translator.md` | An agent of the chart | `agents/translator/SOUL.md` (who it is), `AGENTS.md` (how it works), and its entry in `chart.json` |
| The prompt written for one call | A **brief**: the instruction of one step | `flows/<flow>/briefs/translate.md` |
| The script that chains the calls | The **steps** of the flow, linked by what they read and write | `flows/<flow>/flow.json` |
| `for lang in …` | `"each": "languages"`: one instance of the step per choice | the step |
| "Ask me before going on" | A step done by a person: `"by": "human"` | the step |
| "If the check fails, translate again" | `"verdict": { "back": "<step>" }` | the step that checks |
| `try` / `sleep` / `retry` around an API call | `"retry": { "times": 2, "wait": "1m" }` | the step |
| A helper in Node, Python or shell | A step done by a script: `"by": "script"` | `flows/<flow>/scripts/` |
| An API key in `.env` | The **secret** of a service the flow declares | `services` in `flow.json`, its value on the machine |
| One run of the script | A **run**, with its inputs, its folder and its history | `alta flow start` |

A step never calls another step. It says what it reads and what it writes; the engine starts it when what it reads is there.

## 1. Create the chart

```sh [Terminal]
alta chart new course-localization-crew --kind team
```

The folder to reach:

```text [course-localization-crew/]
chart.json
agents/translator-a/SOUL.md, AGENTS.md        one folder per agent
agents/editor/…
flows/course-localization/flow.json           the flow: its folder's name is its id
flows/course-localization/briefs/translate.md one instruction per agent step
flows/course-localization/scripts/avatar.mjs  one file per script step
```

## 2. Turn each subagent into an agent

Move the body of each subagent's file into `agents/<id>/SOUL.md`: who the agent is and how it judges. Keep what is true for every call; what is said for one call goes into a brief (step 3). In `AGENTS.md`, say how it works inside a flow:

```md [agents/translator-a/AGENTS.md]
- Each message is one step of the flow: the instruction, then what to read and where to write.
- Read only the files the message names. Write only in the folders it names.
- End the answer with the line of JSON the message asks for, and nothing after it.
```

Declare it in `chart.json`, with the files of its instructions and the tools it may use. The engine works out the step that creates it, `agent-translator-a`:

```json [chart.json]
"needs": { "model": { "features": ["tools"] } },
"agents": {
  "translator-a": {
    "displayName": { "en": "Translator A", "fr": "Traducteur A" },
    "description": { "en": "Translates the script, close to the source.", "fr": "Traduit le script, au plus près de la source." },
    "instructions": ["agents/translator-a/SOUL.md", "agents/translator-a/AGENTS.md"],
    "tools": ["fs.write"]
  }
}
```

An agent's id is its name on the whole machine, next to the agents of the other charts: pick ids of your own (`translator-a`, not `reviewer`).

`needs.model` is the AI the owner chose in the Setup (Claude, ChatGPT or a local model), or since then in **Settings > Accounts** (Gemini and Antigravity too). The agents of a chart run on the machine's runtime; the tools of a subagent (`Read`, `Write`, `Bash`) become Alta's (`fs.read`, which every agent has unless it is denied, `fs.write`, `shell.run`): the list is in the [chart reference](/charts/reference). An agent thinks with that AI: a flow written for Claude gives the same work when the owner chose Claude in the Setup, and a small local model may not follow a long brief.

To put agents on different models, give each one a need of its own with a `strength` (`light`, `mid`, `strong` or `strongest`), and name it on the agent:

```json [chart.json]
"needs": { "model-fast": { "strength": "light" }, "model-deep": { "strength": "strong" } },
"agents": {
  "translator-a": { "model": "model-deep", … },
  "translator-c": { "model": "model-fast", … }
}
```

Each agent then gets the model of that strength from the AI the owner chose: the chart runs with Claude, ChatGPT or Gemini, unchanged. See [Needs](/charts/concepts/needs).

A service that is not a model of the machine (DeepL, Mistral) is called from a step done by a script, its key the secret of a service (step 4): three translations by three providers are three script steps, then an agent step that picks.

## 3. Turn the script into steps

Read the script that chains the calls, and write one step per call. Three kinds of step:

```json [flows/course-localization/flow.json]
{
  "schema": "alta.flow/0.1",
  "id": "course-localization",
  "version": "0.1.0",
  "title": { "en": "Localize a video course", "fr": "Localiser un cours vidéo" },
  "chart": "course-localization-crew",
  "inputs": {
    "languages": { "kind": "choices", "label": { "en": "Target languages", "fr": "Langues cibles" },
      "choices": [ { "id": "en", "label": { "en": "English", "fr": "Anglais" } }, { "id": "nl-be", "label": { "en": "Flemish", "fr": "Flamand" } } ] },
    "script": { "kind": "file", "accept": ["md", "txt"], "label": { "en": "Script with timecodes", "fr": "Script avec timecodes" } }
  },
  "services": [
    { "id": "heygen", "title": { "en": "HeyGen (avatar and voice)", "fr": "HeyGen (avatar et voix)" }, "hosts": ["api.heygen.com"],
      "data": ["prompts", "media"], "secret": "HEYGEN_API_KEY", "spends": "service", "limit": { "atOnce": 3 } }
  ],
  "steps": [
    { "id": "translate-a", "title": { "en": "Translate, close to the source", "fr": "Traduire au plus près de la source" },
      "by": "agent", "agent": "translator-a", "brief": "briefs/translate.md", "each": "languages",
      "reads": ["script"], "writes": ["draft-a"], "tools": ["fs.read", "fs.write"],
      "spends": "model", "timeout": "30m", "retry": { "times": 2, "wait": "1m" } },

    { "id": "pick", "title": { "en": "Keep the best translation", "fr": "Garder la meilleure traduction" },
      "by": "agent", "agent": "editor", "brief": "briefs/pick.md", "each": "languages",
      "after": ["translate-a", "translate-b", "translate-c"], "reads": ["draft-a", "draft-b", "draft-c"], "writes": ["text"],
      "tools": ["fs.read", "fs.write"], "spends": "model", "timeout": "30m" },

    { "id": "text-review", "title": { "en": "Approve the texts", "fr": "Valider les textes" },
      "by": "human", "ask": "review", "each": "languages",
      "after": ["pick"], "reads": ["text"], "verdict": { "back": "pick", "max": 5 }, "timeout": "7d" },

    { "id": "avatar", "title": { "en": "Generate the avatar", "fr": "Générer l'avatar" },
      "by": "script", "run": "scripts/avatar.mjs", "service": "heygen", "each": "languages",
      "after": ["text-review"], "reads": ["text"], "writes": ["avatar-video"],
      "spends": "service", "timeout": "1h", "retry": { "times": 2, "wait": "5s" } }
  ],
  "outputs": ["avatar-video"]
}
```

`translate-b` and `translate-c` are left out of this excerpt: each is `translate-a` with its own `id`, `agent` and `writes` (`draft-b`, `draft-c`). `alta lint` refuses `pick` until they are there.

- **A step done by an agent** (`"by": "agent"`). The engine sends the agent the brief, then the list of what to read and the folders to write in, as absolute paths. The agent must leave a file in each folder of `writes`, and end its answer with one line of JSON: `{"note": {"en": "…", "fr": "…"}}`, or `{"verdict": "yes"}` / `{"verdict": "no", "comment": "…"}` when the step has a `verdict`.
  A brief says what to do and names the files: what the step reads is a folder per name, and the next step must know which file to open.

  ```md [flows/course-localization/briefs/translate.md]
  Translate the script into the language of this step. Keep the timecodes and the line breaks.
  Write the translation as `text.md` in the folder given for your output.
  ```

- **A step done by a person** (`"by": "human"`). The run waits, for days if needed. `"ask": "review"` takes a yes, or a no with a comment; `"files"` takes files; `"text"` takes a text.
- **A step done by a script** (`"by": "script"`). Step 4.

A step that must look at an image or a video is a script for now: the OpenClaw runtime gives its agents no tool to see media, so the script cuts the frames and calls a model that sees them.

What links them:

- `reads` and `writes` name what goes from step to step. A name that no step writes is an input of the run.
- `each` makes one instance of the step per chosen value: `translate-a@en`, `translate-a@nl-be`. They run side by side.
- `each` also takes what an earlier step writes, when the items are found during the run (the books on a subject, the pages of a site): `"each": "books"`, where a step before has `"writes": ["books"]` and leaves `items.json` in that folder, `{ "items": [{ "id": "tao-of-health", "title": "The Tao of Health" }] }`, 100 items at most. The step then runs once per item, `note@tao-of-health`, and reads the folder `books` to find what its item is. The example `examples/flow/reading-list` runs with scripts only.
- `after` waits for other steps. `when` skips a step: `"when": { "input": "script", "is": "absent" }` transcribes only when no script was given.
- `verdict.back` is the loop: a no sends the work back to the named step, with the comment, at most `max` times.
- `retry` tries a failed step again: give one to every agent step and every call to a service. `timeout` ends a step that takes too long.

Every field is in the format [alta.flow/0.1](/reference/advanced/specs/alta-flow-0.1).

## 4. Keep the code as scripts

A step done by a script runs one file of the flow's folder: `node` for `.mjs` and `.js`, `python3` for `.py`, `sh` for `.sh`. It receives one JSON document on standard input, and writes its results as files:

```js [flows/course-localization/scripts/avatar.mjs]
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const step = JSON.parse(readFileSync(0, "utf8"));
// step.item        "en"                       the instance, when the step has `each`
// step.inputs      { languages: ["en", …] }   the choices and texts of the run
// step.reads       { text: "<folder>", profiles: "<file>" }
//                  a step's output is the folder it wrote; a file given at start is the file's path
// step.writes      { "avatar-video": "<folder>" }
// step.comments    what was said when the step is done again
const text = readFileSync(join(step.reads.text, "text.md"), "utf8");
const profiles = step.reads.profiles ? JSON.parse(readFileSync(step.reads.profiles, "utf8")) : {};
const key = process.env.HEYGEN_API_KEY;        // the secret of the step's service, and no other
// … call the service, wait for the video …
writeFileSync(join(step.writes["avatar-video"], "avatar.mp4"), video);
console.log(JSON.stringify({ note: { en: "avatar generated", fr: "avatar généré" } }));   // the last line of output: the outcome
```

A `.sh` script reads the same document; without `jq`, Node (there on every machine that runs the engine) picks the paths:

```sh [flows/course-localization/scripts/edit.sh]
step=$(cat)
get() { printf '%s' "$step" | node -e 'let s="";process.stdin.on("data",c=>s+=c).on("end",()=>{let v=JSON.parse(s);for(const k of process.argv[1].split("."))v=v?.[k];console.log(v??"")})' "$1"; }
out=$(get writes.video-out)
ffmpeg -y -i "$(get reads.avatar-video)/avatar.mp4" -c copy "$out/video.mp4" >&2
echo '{"note":{"en":"video edited","fr":"vidéo montée"}}'
```

Exit 0 is success; any other code fails the step, and its `retry` decides what follows. The reason people read is the last line, `{"error": {"en": "…", "fr": "…"}}`, or the end of what the script wrote on its standard error. The script sees a small environment: `PATH`, `HOME`, the run and the step, and the secret of its own service. A secret is never written in the flow. Its value is one line `HEYGEN_API_KEY=…` in `~/.local/state/alta/flows/secrets.env` on the machine, a file only its owner reads (`chmod 600`). `alta flow show` lists the secrets a flow needs and whether each is set; a run does not start while one is missing.

The service is declared twice: in `services` of `flow.json` (what the step may call, and its secret), and in `external.services` of `chart.json` (what the owner reads before installing). A step names one service and gets its one secret: a voice from ElevenLabs then an avatar from HeyGen are two steps, the second reading what the first wrote. The `hosts` of a service say where its data goes, for the owner to read; the engine does not block other hosts.

## 5. Ship the flow in the chart

```json [chart.json: extensions → ai.altasystem.engine]
"requires": { "charts": [ { "id": "alta-os", "version": ">=0.5.0" }, { "id": "flows-inngest", "version": ">=0.4.0" } ] },
"flows": ["flows/course-localization"],
"parts": [
  { "id": "flow", "do": "flow.add", "args": { "flow": "course-localization" }, "last": true,
    "requires": ["agent-translator-a", "agent-translator-b", "agent-translator-c", "agent-editor"],
    "undo": "auto", "proof": [{ "type": "flow", "id": "course-localization" }] }
]
```

All of this goes in the engine's extension, with `"requires": ["ai.altasystem.engine"]` at the root of `chart.json`. `"last": true` puts the part after the steps that create the agents.

Each secret of the flow also needs a sign-in, `flow.secret`, so that the owner gives the key when the chart is installed. Without it, `alta lint` answers <ErrorRef id="chart.flow-secret" />. The service in `external.services` names it with `"signin": "heygen"`.

```json [chart.json: extensions → ai.altasystem.engine]
"signins": {
  "heygen": { "use": "flow.secret", "args": { "name": "HEYGEN_API_KEY", "label": "HeyGen" },
    "proof": { "type": "flow-secret", "name": "HEYGEN_API_KEY" },
    "why": { "en": "A HeyGen API key, paid by use: the avatar and its voice are generated there.", "fr": "Une clé d'API HeyGen, payée à l'usage : l'avatar et sa voix y sont générés." } }
}
```

More in [Ship flows and triggers](/charts/guides/ship-flows).

## 6. Check and install

```sh [Terminal]
alta lint course-localization-crew
alta template course-localization-crew
alta install ./course-localization-crew --yes
alta status course-localization-crew
```

`alta lint` reads the chart and its flow: every step names an agent of the chart, a brief or a script that exists, and what it reads is written by a step or given as an input. `alta install` creates the agents and adds the flow to the machine with its scripts, as the plan shows them. It does not take the key: it stops at the sign-in `heygen` when the key is not on the machine yet. Give the key in the app, then run `alta upgrade course-localization-crew --yes`.

## 7. Start a run and follow it

```sh [Terminal]
alta flow list
alta flow show course-localization
alta flow start course-localization languages=en,nl-be script=./lesson-1.md --title "Lesson 1"
alta flow status <run> --watch
```

`alta flow start` prints the id of the run. A file input takes a path; a choices input takes `a,b`. The example of the repository also requires `video=` and `scorm=`: `alta flow show` lists the inputs. The run goes on Inngest: each step is tried, kept and shown in Inngest's own interface, whose address `alta flow status` prints. In the Alta OS app, the **Flows** page shows the same flow, its runs, the graph of its steps and what waits for a person.

When a step waits for a person, `alta flow status` says which, and the command that answers it:

```sh [Terminal]
alta flow answer <run> text-review@en yes
alta flow answer <run> text-review@nl-be no "Use 'je', never 'u'"
```

A no sends the work back to `pick` for that language only, with the comment; the other language goes on.

Each run has its folder, `~/.local/state/alta/flows/runs/<run>/`: `inputs/`, `work/<name>@<item>/` (what the steps wrote) and `logs/` (the output of each script and each agent).

When a step fails, `alta flow status <run>` says which one and why. The whole exchange is in `logs/` of the run: the message each agent received and its answer, the output of each script.

- **Take the run up again.** Once the cause is fixed (a service back up), `alta flow retry <run>` takes the run up again from the step that failed. What was done stays done, so an avatar already generated is not paid twice.
- **One language fails alone.** A language that fails holds back only its own next steps: the other languages go on and their reviews still wait for an answer. `retry` works at once, while the others wait, and takes up only what failed.
- **A corrected script.** A run runs its own copy of the flow, checked before each step: a script corrected afterwards does not reach it. With the engine's own command, `npx alta-flow retry <run> --flow <folder>` gives the run the corrected flow once that folder is approved (same id, same steps; `--flow <flow id>` takes the copy added to the machine), also while the other languages wait. Otherwise start a new run.

## Run it without Alta OS {#run-it-without-alta-os}

On Linux, or on a Mac without Alta OS, the same flow runs with the engine's own command, `alta-flow`, and Claude Code does the agent steps: no runtime, no `alta install`. It takes three things:

- Node 22.18 or later (the engine reads its TypeScript directly).
- The `claude` command, signed in.
- A clone of the repository, where `npx alta-flow` runs the command.

Put the clone, the chart and the course's files side by side:

```sh [Terminal]
mkdir altacross && cd altacross     # put the course's files here: course.mp4, course.zip, lesson-1.md
git clone https://github.com/altasystem-ai/alta && (cd alta && npm ci)
cp -R alta/examples/chart-flow/course-localization-crew .      # your chart, here the example
cd alta
export ALTA_FLOW_AGENTS=claude
F=../course-localization-crew/flows/course-localization
npx alta-flow check $F
npx alta-flow approve $F
mkdir -p ~/.local/state/alta/flows && echo 'HEYGEN_API_KEY=stub' >> ~/.local/state/alta/flows/secrets.env && chmod 600 ~/.local/state/alta/flows/secrets.env
npx alta-flow start $F languages=en,nl-be video=../course.mp4 scorm=../course.zip script=../lesson-1.md profiles=../course-localization-crew/profiles.json --engine local
npx alta-flow status <run> --watch       # from another terminal
npx alta-flow answer <run> text-review@en yes
```

What the commands do:

- **The inputs.** A path given as an input is read from the folder the command runs in (here `alta/`), and the file is copied into the run: cloned at no cost on APFS (Mac), Btrfs or XFS, a full copy on ext4.
- **The profiles.** The example's `profiles.json` holds one object per language (`avatar`, `voice`, `address`, `variant`, `words`): the agents read it as given and the avatar script picks the avatar and the voice from it, so the fields are yours to choose. Without `profiles`, the first step of each language asks a person for its profile (`npx alta-flow answer <run> profile@en --text "…"`).
- **The secret.** The secret line is for the example's stub avatar script: any value does, the real one is your HeyGen key.
- **The variable.** Every terminal that runs `start`, `answer` or `retry` on the local engine needs `ALTA_FLOW_AGENTS=claude`: those commands do the steps that follow. Without it, `check` and `start` say so at once.
- **After a crash.** `npx alta-flow resume` picks up the local runs (a step that was running runs again).

What Claude Code gets:

- **One call per step.** Each agent step is one `claude -p` in the run's folder, with only the step's tools and none of the machine's Claude Code settings, MCP servers or hooks. Its file tools stay in the run's folder.
- **The agent of the chart.** Its `SOUL.md` and `AGENTS.md` come first in the message. Its tools are the step's `tools` (files, shell and web): a tool of an MCP server is not given to Claude Code, and `check` refuses such a step.
- **Its model.** The one its need pins, an `anthropic/` model. `check` refuses an agent pinned to another provider: Claude Code runs Claude models only. A need with only a `tier` pins nothing: the agent then runs on Claude Code's own default model.
- **A small environment.** Only what reaches its model: `ANTHROPIC_*`, the `CLAUDE_*` of its sign-in, provider and limits, the proxy, and more with `ALTA_FLOW_AGENT_ENV=NAME,…`. A key of a service or a token of the machine never reaches an agent.
- **A limit.** The agent steps of the example name the service `claude`, whose `limit.atOnce` of 4 keeps at most four `claude -p` running at once over every run, so ten languages never start thirty agents together.

`--engine local` runs the steps inside the command that is running: `start`, then each `answer`, return only once the run waits for a person again, ends or fails. That is fine to try a flow; with steps of 10 to 30 minutes it holds the terminal. For real work, run it on Inngest: each run survives a restart, waits days for a person without holding a process, and shows in a dashboard.

```sh [Terminal]
(cd runners/inngest && npm ci)
DO_NOT_TRACK=1 npx --yes inngest-cli@1.53.0 dev --host 127.0.0.1 --no-discovery -u http://127.0.0.1:3939/api/inngest &
INNGEST_DEV=1 ALTA_FLOW_AGENTS=claude node runners/inngest/worker.mjs $F &
npx alta-flow start $F languages=en video=../course.mp4 scorm=../course.zip profiles=../course-localization-crew/profiles.json --engine inngest
```

The dashboard is at http://127.0.0.1:8288, and `npx alta-flow status <run>` prints the page of the run. `--host 127.0.0.1` keeps it on this machine. The chart's `support.platforms` and `requires` are for `alta install`; `alta-flow` does not read them.

On a server, follow `runners/inngest/README.md` rather than the commands above:

- `inngest start` with its Redis instead of `inngest dev` (which keeps runs in memory), and a worker that serves the flows added with `npx alta-flow add`.
- An API key for Claude Code (`ANTHROPIC_API_KEY`, in the worker's environment) rather than a sign-in.
- On Linux, `runners/inngest/systemd/` has two user services that keep Inngest and the worker running and start them with the machine.

## 8. Change it

Change a brief, a script or a step, raise `version` in `chart.json` (and in `flow.json`), then:

```sh [Terminal]
alta lint course-localization-crew
alta upgrade ./course-localization-crew --yes
```

The upgrade writes the agents whose files changed, and replaces the flow on the machine; its plan marks each part kept, changed, new or removed. What a part the new version no longer has had made is taken away by the upgrade, with a step of its own; a part that cannot be undone stays, and the plan says so. A run that already started keeps the flow it started with; the next run takes the new one.

Without Alta OS, the engine's own command does the same, from the clone, in this order (the served flow never stops):

```sh [Terminal]
npx alta-flow approve ../course-localization-crew/flows/course-localization
npx alta-flow add ../course-localization-crew/flows/course-localization
npx alta-flow retry <run> --flow course-localization     # a run already going takes it too
```

## 9. React to what happens

Every run says what happens as events: a step failed, an agent refused, a run ended. A second flow of the chart starts on one of them by itself, for example an agent that reads each refusal and writes what to change. The example ships it as `refusal-review`; [Emit events](/charts/guides/emit-events#engine-events) shows how.

## Hand it to a coding agent

Your coding agent can do this port. Give it the docs and the checks ([Use with an AI agent](/start/agents)):

```text [Prompt]
Read https://docs.altasystem.ai/llms.txt, then
https://docs.altasystem.ai/charts/guides/flow-from-claude-agents.md
and https://docs.altasystem.ai/reference/advanced/specs/alta-flow-0.1.md.
Port the flow in ./claude-version (subagents in .claude/agents,
chained by run.sh) to a chart in ./course-localization-crew that
ships one flow. Run `alta lint course-localization-crew` after every
change and fix every problem. Then install it, start a run with
`alta flow start`, follow it with `alta flow status`, and fix what
fails until the run ends.
```

To remove it all: `alta uninstall course-localization-crew --yes` archives the agents and takes the flows off the machine. The runs stay, each in its folder.

<NextSteps :items="[
  { title: 'Ship flows and triggers', text: 'Start a flow on an event of the chart, or at a time.', link: '/charts/guides/ship-flows', kind: 'guide' },
  { title: 'alta flow', text: 'Start, follow and answer the runs from a terminal.', link: '/reference/cli/flow', kind: 'reference' },
  { title: 'alta.flow/0.1', text: 'The format of a flow: inputs, steps, verdicts, services, runs.', link: '/reference/advanced/specs/alta-flow-0.1', kind: 'reference' },
]" />
