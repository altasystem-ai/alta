# Alta OS and Alta World

Alta OS turns a personal agent setup (OpenClaw agents, their skills, automations and sign-ins) into packages that
anyone can install with one command and a clear "yes". The packages are **Agent Charts**: one folder with a
`chart.json` that says what an agent needs, checked by the same rules everywhere. **Alta World** is a 2D game
that draws your real machine as a world: every quest is a real setup step, and it only counts once the machine
proves it is done.

- Docs: [docs.altasystem.ai](https://docs.altasystem.ai)
- Chart catalogue: [registry.altasystem.ai](https://registry.altasystem.ai) (its sources: [altasystem-ai/registry](https://github.com/altasystem-ai/registry))
- Code: [github.com/altasystem-ai/alta](https://github.com/altasystem-ai/alta)

![The game in demo state: the tracked quests panel, with a campaign quest and two daily quests](docs-world/public/shots/quickstart-game.png)

> Status: **alpha**, early and moving fast. The formats are versioned (`alta.chart/0.1`, `alta.game/0.3`, ...) and may still
> change through the [RFC process](rfcs/README.md). Read [What is real today](#what-is-real-today) before you rely
> on anything.

## Install and play

You need macOS (Linux is not tested yet), Node 20 or later, git, and Google Chrome for the browser tests.

```sh
git clone https://github.com/altasystem-ai/alta.git
cd alta
npm install
./play.sh --demo     # an invented demo machine, nothing of yours is read
```

`./play.sh --demo` builds the game if needed, starts the local server on `127.0.0.1` and opens the browser. Without
`--demo`, the game reads the system map that the Alta OS engine writes on your machine
(`~/.local/share/galaxy/system-map.json`); with no map, it has little to show.

Move with WASD or the arrows, `E` to talk or look, `Q` for the quest log, `Esc` to close. `1`, `2`, `3` (or `U`)
switch universe: the same state, drawn as an ocean, a galaxy or a fantasy realm.

**Writes to OpenClaw are off by default.** A quest shows its plan (what would change, through which command, which
steps need your explicit yes), but the server only runs actions that change your machine when you start it with
the matching flag (`--allow-install`, `--allow-setup`, ...), and even then each run waits for your agreement.
`./play.sh` turns on one capability, `--allow-ask` (the game may send a prepared message to your agents); start it
with `--no-ask` to turn that off too.

## Three ways in

| You want to | Start here | The format |
|---|---|---|
| **Package an agent** so others can install it | `alta chart new my-agent --kind agent`, then the [chart quickstart](docs-site/charts/quickstart.md) | [`alta.chart/0.1`](docs/standards/alta-chart-0.1.md) |
| **Write a quest pack or a universe** | the [quest pack guide](docs-world/guides/quests/create-pack.md), the [universe guide](docs-world/guides/universes/create.md) | [`alta.game/0.3`](docs/standards/alta-game-0.3.md), [`alta.universe/0.1`](docs/standards/alta-universe-0.1.md) |
| **Use the UI kit** in your own app | [`packages/ui-core`](packages/ui-core) (framework-free logic) and [`packages/ui`](packages/ui) (web components) | renders the formats above, adds nothing |

The `alta` command creates, checks (`alta lint`), previews (`alta world dev`), packages and installs all of them. Until it
is on npm, install it from this repository: `npm install --global ./tools/cli` (see
[Install the CLI](docs-site/start/install.md)). The developer docs live in [`docs-site/`](docs-site/index.md)
(`npm run docs:dev` to read them locally); the quest and world guides in [`docs-world/`](docs-world/index.md)
(`npm run docs:world:dev`). `npm run docs:build` then `npm run docs:preview` serves them as one site, as
docs.altasystem.ai will.

## Repository layout

```
docs/standards/   the formats, one page per contract; the code is the reference
core/             format validators, world model, quests, runs; pure TypeScript, reads no disk
content/          universe-neutral quests, texts, demo fixture
universes/        one folder per universe (claw, space, ember) and the kit to make one
client/           the game (canvas 2D, vanilla TypeScript)
server/           the local server (Node, no dependency): 127.0.0.1, token, Host and Origin checks
engine/           the Alta OS engine (shell and Python): install steps, hooks, system map
modules/          Alta's own module charts (voice, Google, reMarkable, ...)
agents/           the core agents and their chart
packages/         @altasystem/sdk, @altasystem/ui-core, @altasystem/ui
tools/            the alta CLI, the author MCP server, the world forge
shell/            the desktop app (Electron)
docs-site/        the developer docs (VitePress)
docs-world/       the docs for quest and world authors (VitePress, reusing docs-site/)
docs-company/     the docs of the team workspace (VitePress, reusing docs-site/)
examples/         valid examples of every format; examples/_wanted: forms the formats cannot say yet
tests/            vitest, Playwright (tests/e2e) and the fake programs the tests run against (tests/fakes)
rfcs/             proposals to change a format
```

## What is real today

- Real: the formats and their validators, `alta lint`, `alta package`, `alta install` printing its plan, the game
  in demo state and on a machine with the Alta OS engine, the read-only proofs, the three universes.
- Real but off by default: executors that write (install, setup, sign-in). They are tested against fake programs;
  each is turned on by a server flag and still asks before it runs.
- Not there yet: a signed public chart index and marketplace, packages on npm, paid charts. Designs are
  in [`docs/oss/`](docs/oss/) and [`ROADMAP.md`](ROADMAP.md).
- Nothing in the game is invented: an element without a real source is drawn with a hatched tag and counted.

## Checks

```sh
npm run build && npx tsc --noEmit && npx vitest run && npm run check:content && npm run docs:build
zsh engine/tests/run.sh
npx playwright test --trace off      # demo and write servers on a temporary home, with fake programs
```

## Contributing, security, conduct

- [CONTRIBUTING.md](CONTRIBUTING.md): how a change gets in, the "format first" rule, the CLA ([CLA.md](CLA.md)).
- [SECURITY.md](SECURITY.md): report a vulnerability privately, never in a public issue.
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), [GOVERNANCE.md](GOVERNANCE.md), [SUPPORT.md](SUPPORT.md).

## Licence

Two licences, by folder ([LICENSE](LICENSE) has the map): the standard (`docs/standards/`), `core/`, the SDK, the
CLI, the UI kit and the runtime conformance charts (`runtimes/conformance/`) are under **Apache-2.0**; the engine (Alta OS), its modules and agents, the server, the game
(Alta World) and the desktop app are under the **Functional Source License** (FSL-1.1-ALv2): free for any use but
offering them as a competing commercial product or service, and each version becomes Apache-2.0 two years after its
release. Why: [docs/oss/LICENSING.md](docs/oss/LICENSING.md). The names and logos are not licensed by the code licence: [TRADEMARKS.md](TRADEMARKS.md).

Copyright Cervantes Technology (Alta System). The hosted service that runs worlds for players (its control plane,
billing and gateway) is not part of this repository.
