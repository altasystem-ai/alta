# Examples

Working files for the formats of this repository: charts, flows, a charts repository, the documents the engine
writes, and content for Alta World (the game built on Alta OS). The docs site draws its code blocks from these files,
and the tests read them: `tests/examples.test.ts`, for one, checks a file with the validator its file name calls for.

## Try one

You need Node 20 or later and the `alta` command (`npm install --global @altasystem/cli`). From the root of a clone:

```sh
alta lint examples/chart-agent/morning-brief
alta template examples/chart-agent/morning-brief
```

`alta lint` validates the chart. Its output:

```text
ok   examples/chart-agent/morning-brief (chart)
     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0])
1 checked, 0 errors, 0 warnings
```

`alta template` prints what installing the chart does on a machine: the runtime, the needs, the risk, the values, the
sign-ins, the parts and the proofs. Both commands only read.

## The folders

Links that start with `docs.altasystem.ai/world` lead to the documentation of Alta World; the others lead to the
documentation of Agent Charts and Alta OS, or to a standard of [`docs/standards/`](../docs/standards/README.md).

| Folder | What it shows | Used by |
|---|---|---|
| [`minimal/`](minimal/) | `my-chart/`, the smallest chart that passes `alta lint`, and the smallest files of the formats of Alta World (quests, a mission, an onboarding, cinematics) | World reference: [quests](https://docs.altasystem.ai/world/reference/standards/quests), [onboarding](https://docs.altasystem.ai/world/reference/standards/onboarding), [cinematics](https://docs.altasystem.ai/world/reference/standards/cinematics), [mission](https://docs.altasystem.ai/world/reference/standards/mission) |
| [`chart-agent/`](chart-agent/) | Six agent charts: `morning-brief` (values, an automation, repairs), `issue-scout` (an MCP server in a plugin, its key asked), `people-notes` (a plugin with a skill and a server), `social-posts` and `space-lead` (agents of a space), `teaser-editor` (resources of the machine, an automation, quests for Alta World in its extension) | [Anatomy of a chart](https://docs.altasystem.ai/charts/concepts/anatomy), [Package an agent](https://docs.altasystem.ai/charts/guides/agent), [Declare repairs](https://docs.altasystem.ai/charts/guides/repairs), [alta-chart-0.2](../docs/standards/alta-chart-0.2.md) |
| [`chart-team/`](chart-team/) | Two team charts: `studio` (two agents, events, a flow) and `support-desk` (agents, flows, an MCP server in a plugin, repairs) | [How it fits together](https://docs.altasystem.ai/charts/concepts/overview), [Deploy a team chart](https://docs.altasystem.ai/charts/tour), [alta-event-0.1](../docs/standards/alta-event-0.1.md) |
| [`chart-module/`](chart-module/) | Four module charts: `connector` (connects a space to an issue tracker through its online MCP server, read only), `alta-architecture` (a team of development agents installed in the repository of a project), `project-review` (an automation in each project: the space's lead says every week what changed) and `reading-digest` (settled in a conversation after its install, its output in sections) | [Make a connector chart](https://docs.altasystem.ai/charts/guides/connector), [Personalise a chart](https://docs.altasystem.ai/charts/guides/personalise), [What a chart makes](https://docs.altasystem.ai/charts/guides/output), [alta-spaces-0.1](../docs/standards/alta-spaces-0.1.md) |
| [`library-connector/`](library-connector/) | `wolne_lektury.py`, a connector of `library-fetch` for a library of public-domain books, its offline test, the prompt that asks an agent for another one, and what each command printed on a real run (`output/`) | [Write a book connector](https://docs.altasystem.ai/charts/guides/library-connector) |
| [`chart-bundle/`](chart-bundle/) | `space-starter`: a bundle, three published charts installed together after one consent, one of them optional | [Bundle a whole service](https://docs.altasystem.ai/charts/guides/bundle), [alta-chart-0.2](../docs/standards/alta-chart-0.2.md) |
| [`chart-database/`](chart-database/) | `notes-store`: a module that keeps its data in a database of its own, with vector search | [Own a database](https://docs.altasystem.ai/charts/guides/own-database) |
| [`chart-flow/`](chart-flow/) | Two charts that carry a flow: `course-localization-crew` (a team of five agents) and `voice-tasks` (one agent) | [Emit events](https://docs.altasystem.ai/charts/guides/emit-events), [Port a flow built with Claude agents](https://docs.altasystem.ai/charts/guides/flow-from-claude-agents) |
| [`chart-community/`](chart-community/) | `reading-log`: a content chart of a community author, its `source` pinned to a commit and a digest | [Pin a commit and fill source](https://docs.altasystem.ai/recipes/pin-commit) |
| [`flow/`](flow/) | Five flows on their own, each a `flow.json` with its briefs or its scripts: `reading-list`, `translate-review`, `weekly-posts`, `voice-memo`, `course-localization` | [Ship flows and triggers](https://docs.altasystem.ai/charts/guides/ship-flows), [Give an agent a skill learned from books](https://docs.altasystem.ai/charts/guides/learn-from-books), [alta-flow-0.1](../docs/standards/alta-flow-0.1.md) |
| [`space/`](space/) | Two charts of one space (`director`, `marketing`) and what the space knows (`knowledge/`: a profile and documents) | [Share what a space knows](https://docs.altasystem.ai/charts/guides/space-knowledge), [Give the page of your agent its own tabs](https://docs.altasystem.ai/charts/guides/instance-views), [alta-knowledge-0.1](../docs/standards/alta-knowledge-0.1.md) |
| [`dashboards/`](dashboards/) | `reporter/`, an agent chart that keeps a dashboard in its working folder, and the two files such an agent writes: `orders-week.html`, the page, and `orders-week.json`, its record | [An agent that makes a dashboard](https://docs.altasystem.ai/charts/guides/agent-dashboards), [alta-dashboard-0.1](../docs/standards/alta-dashboard-0.1.md) |
| [`spaces/`](spaces/) | `spaces.json`, the spaces of a machine, and `_refused/`: charts and documents the validator refuses | [alta-spaces-0.1](../docs/standards/alta-spaces-0.1.md) |
| [`threads/`](threads/) | Two agents of one space that talk to each other (`lead`, `writer`) and the thread the engine writes (`thread.json`) | [Agents that talk to each other](https://docs.altasystem.ai/charts/guides/agent-threads), [alta-thread-0.1](../docs/standards/alta-thread-0.1.md) |
| [`charts-repo/`](charts-repo/README.md) | A whole charts repository: a chart, pointers to charts kept elsewhere, publishers, review results, the signed index and its key | [Run a charts repository](https://docs.altasystem.ai/marketplace/run-a-repository), [alta-index-0.1](../docs/standards/alta-index-0.1.md), [alta-attestation-0.1](../docs/standards/alta-attestation-0.1.md) |
| [`system/`](system/) | Two documents of the state of a machine (`alta.system/1`): one with the `default` space alone, one with a second space and its roles | [alta-system-1](../docs/standards/alta-system-1.md) |
| [`decisions/`](decisions/) | The owner's queue of decisions (`decisions.json`) and standing agreements (`agreements.json`) | [alta-decisions-0.1](../docs/standards/alta-decisions-0.1.md) |
| [`sdk/`](sdk/) | Short scripts that call `@altasystem/sdk`: validate, explain, pack, scaffold, schemas, steps; `world/` for the formats of Alta World | [TypeScript SDK](https://docs.altasystem.ai/reference/sdk/) |
| [`recipes/`](recipes/) | The files of the recipes: a GitHub Actions workflow, VS Code settings for the JSON Schemas, a Node script that checks a file, an MCP configuration, a skill (`skill/meeting-notes`, a `SKILL.md`), and files for Alta World (a daily quest, a quest generator, a script that lists the texts with no French) | [Check a repository in GitHub Actions](https://docs.altasystem.ai/recipes/ci-github-actions), [Get autocomplete in an editor](https://docs.altasystem.ai/recipes/editor-schemas), [Check a file from a Node script](https://docs.altasystem.ai/recipes/validate-from-node), [Package a skill](https://docs.altasystem.ai/charts/guides/skill) |
| [`ci/`](ci/) | `alta-check.yml`: a GitHub Actions workflow that runs `alta lint` on every push and pull request | World guide: [Validate in CI](https://docs.altasystem.ai/world/guides/tools/validate-ci) |
| [`mcp/`](mcp/) | `mcp.json`: the configuration that gives an agent the author MCP server (`alta mcp --author --root <dir>`) | [Set up the author MCP](https://docs.altasystem.ai/reference/mcp/setup) |
| [`ui/`](ui/) | `plan-card/`: a page that shows one plan card with `@altasystem/ui` | [Quickstart: a plan card](https://docs.altasystem.ai/ui/quickstart) |
| [`chart-content/`](chart-content/) | `evening-words`: a content chart that carries a quest and the game's own words for its install, in `extensions["alta.world"]` | [alta-world-extension-0.1](../docs/standards/alta-world-extension-0.1.md), World reference: [Chart extension](https://docs.altasystem.ai/world/reference/standards/chart-extension) |
| [`chart-data/`](chart-data/) | `evening-pack`: a content chart that carries two quests | World guide: [Package a quest pack](https://docs.altasystem.ai/world/guides/quest-pack) |
| [`quest-pack/`](quest-pack/) | Quest fragments, one per thing a step can do (checks, actions, a sign-in, a step per operating system, resources), and a branch of its own (`focus.game.json`) | World guide: [Create a quest pack](https://docs.altasystem.ai/world/guides/quests/create-pack) |
| [`signin/`](signin/) | `practice.fragment.json`: a quest with a sign-in step | World guide: [Add a sign-in to your quest](https://docs.altasystem.ai/world/guides/quests/sign-in-step) |
| [`mission/`](mission/) | A quest that sends an agent on a mission (`quest.fragment.json`), with requests and missions as data | World guide: [Send an agent on a mission](https://docs.altasystem.ai/world/guides/missions/send-agent) |
| [`cinematics/`](cinematics/) | `cinematics.json`: scenes (`alta.cinematics/0.1`) | World guide: [Create a cinematic](https://docs.altasystem.ai/world/guides/cinematics/scene) |
| [`journey/`](journey/) | `onboarding.json`: an onboarding made of beats (`alta.onboarding/0.3`) | [alta-onboarding-0.3](../docs/standards/alta-onboarding-0.3.md) |
| [`axes/`](axes/) | Six onboarding variants, each an `axis.json` and its onboarding file | World guide: [Create an onboarding variant](https://docs.altasystem.ai/world/guides/onboarding/variant) |
| [`universe/`](universe/) | A universe pack: `universe.json`, art, palette, vocabulary, copy, onboarding, cinematics | World guide: [Create a universe](https://docs.altasystem.ai/world/guides/universes/create) |
| [`cobaye/`](cobaye/) | A second universe pack (`pack/`) and a branch of quests (`quests/breaks.game.json`) | No documentation page; the tests validate it by its file names |
| [`_wanted/`](_wanted/) | Forms the standards cannot say yet. `cases.json` names, for each one, the file, the validator it is run against and what happens today | `tests/examples.test.ts` checks that each case still behaves as written |

The file [`catalog.json`](catalog.json) is a catalog (`alta.catalog/0.2`) of three of these charts, with their digests.

## Add an example

Put the file in the folder of its format and name it as its neighbours are named: `tests/examples.test.ts` picks the
validator from the file name (`*.fragment.json`, `*.game.json`, `onboarding*.json`, `cinematics.json`,
`catalog.json`, a universe pack by its `art.json`). Check a chart folder with `alta lint <folder>`, then run
`npx vitest run tests/examples.test.ts`.

A page of the docs shows a file through an `<!-- example: examples/<file> -->` comment above a code block: the site
prints what the file holds, never the text the page carries, and the tests compare the two.
