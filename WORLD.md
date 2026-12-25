# Alta World

**Alta World** is a 2D game, an app for Alta OS ([`alta.app/0.1`](docs/standards/alta-app-0.1.md), `apps/world/`): it
opens in the left bar of the Alta OS app, next to Setup, System and Flows. It draws your real machine as a world: your agents, modules and
automations become places and characters, and every quest is a real setup step that only counts once the machine
proves it is done.

- Its docs: [docs.altasystem.ai/world](https://docs.altasystem.ai/world/), in this repository [`docs-world/`](docs-world/index.md)
  (`npm run docs:world:dev` to read them locally).
- Its formats: [the game's standards](docs/standards/world-standards.md) (quests, onboarding, cinematics, universes,
  missions, the `alta.world` extension of a chart, the game's routes).
- Alta OS and Agent Charts, which the game is built on: [README.md](README.md).

![The game in demo state: the tracked quests panel, with a campaign quest and two daily quests](docs-world/public/shots/quickstart-game.png)

> Status: **alpha**, early and moving fast. The game's formats are versioned (`alta.game/0.3`, `alta.universe/0.1`,
> ...) and may still change through the [RFC process](rfcs/README.md).

## Install and play

You need macOS (Linux is not tested yet), Node 22.18 or later, git, and Google Chrome for the browser tests.

```sh
git clone https://github.com/altasystem-ai/alta.git
cd alta
npm install
./play.sh --demo     # an invented demo machine, nothing of yours is read
```

`./play.sh --demo` builds the game and Alta OS's page if needed, starts the local server on `127.0.0.1` and opens
Alta World in Alta OS's page in the browser (the game alone: `/apps/alta.world/`). Without
`--demo`, the game reads the system map that the Alta OS engine writes on your machine
(`~/.local/share/galaxy/system-map.json`); with no map, it has little to show.

Move with WASD or the arrows, `E` to talk or look, `L` for the quest log, `Esc` to close. `1`, `2`, `3` (or `U`)
switch universe: the same state, drawn as an ocean, a galaxy or a fantasy realm.

**Writes to OpenClaw are off by default.** A quest shows its plan (what would change, through which command, which
steps need your explicit yes), but the server only runs actions that change your machine when you start it with
the matching flag (`--allow-install`, `--allow-setup`, ...), and even then each run waits for your agreement.
`./play.sh` turns on one capability, `--allow-ask` (the game may send a prepared message to your agents); start it
with `--no-ask` to turn that off too. With `--demo`, every action stays off, whatever the flags.

## Write for the game

| You want to | Start here | The format |
|---|---|---|
| **Write a quest pack** | `alta world new quest-pack my-first-pack`, then the [quest pack guide](docs-world/guides/quests/create-pack.md) | [`alta.game/0.3`](docs/standards/alta-game-0.3.md) |
| **Create a universe** | the [universe guide](docs-world/guides/universes/create.md) | [`alta.universe/0.1`](docs/standards/alta-universe-0.1.md) |
| **Show a chart in the game** | the `alta.world` extension of a chart | [`alta-world-extension-0.1`](docs/standards/alta-world-extension-0.1.md) |

`alta lint` checks the game's files with the same rules as the game, and `alta world dev <folder>` shows your content
in the game on your machine, in a temporary copy. Both need the `alta` command
[installed from this repository](https://docs.altasystem.ai/start/install#from-the-repository).

## Where the game lives in this repository

```
content/          universe-neutral quests, texts, demo fixture
universes/        one folder per universe (claw, space, ember) and the kit to make one
client/           the game (canvas 2D, vanilla TypeScript)
core/quests, core/world, core/worldmodel, core/onboarding, core/cinematics, core/universe, core/missions, core/layout
                  the game's formats and world model (the apps layer of tests/layers.test.ts)
tools/cli/src/world   the `alta world` commands
docs-world/       the docs for quest and world authors (VitePress, reusing docs-site/)
```

## What is real today

- Real: the game in demo state and on a machine with the Alta OS engine, the three universes, the quests that run
  the install plan of a chart, the read-only proofs.
- Nothing in the game is invented: an element without a real source is drawn with a hatched tag and counted.

The game is under the Functional Source License with the rest of the product ([LICENSE](LICENSE)).
