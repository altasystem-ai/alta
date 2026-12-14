---
title: Install Alta OS
type: tutorial
description: "Install the Alta OS app on a Mac: download it, open it, run its Setup, and see what runs on the machine. The alta command finds it by itself."
---

# Install Alta OS

Alta OS is the engine that installs, proves and repairs charts on a machine. On a Mac it is one desktop app, **Alta OS**: a window with its own server inside. The `alta` command talks to that server, so you need the app running before you can install a chart.

<Prereqs time="10 minutes, then the Setup at your pace">

- A Mac with Apple silicon (M1 or later).
- macOS 13 or later.

</Prereqs>

<Steps>

<Step title="Download it" id="download">

Download `Alta-OS-0.2.4-arm64.dmg` from the [Alta OS 0.2.4 release](https://github.com/altasystem-ai/alta/releases/tag/v0.2.4) on GitHub. The app is signed with a Developer ID and notarized by Apple.

</Step>

<Step title="Move it to Applications" id="move-it">

Open the DMG and drag **Alta OS** onto the **Applications** folder. Eject the DMG.

</Step>

<Step title="Open it" id="open-it">

Open **Alta OS** from Applications or Launchpad. On its first start, the app:

1. copies the engine it carries to `~/alta_system/alta-os`. Every engine command runs from that copy, never from inside the app. A folder already there that the app did not make (a checkout of your own, for example) is used as it is and never touched;
2. starts its server on `127.0.0.1`, on a free port, with a fresh token;
3. opens its window on the **Setup** page.

If macOS still refuses to open it, open **System Settings > Privacy & Security** and click **Open Anyway** next to Alta OS.

</Step>

<Step title="Run the Setup" id="setup">

The Setup page lists its steps in order, from the first to the last, with where each one stands (**Done**, **Already in place**, **Now**, **To do**, **Later**). A click on the step marked **Now** opens its card on the right: what it will do, and a button. The step runs when its button is clicked. When macOS needs the account password, it asks in its own window: the app never sees it. A step that fails says so on its card; **What the program said** unfolds its output, and **Try again** runs it again.

| Steps | What they install |
| --- | --- |
| From **What the setup asks for** to **Give the assistant its name** | Homebrew, Git, Python and Node; the OpenClaw runtime and its tools; the AI it thinks with (Claude or ChatGPT with their sign-in, or a local model with Ollama, nothing to sign in); the main agent and its name. |
| From **Where the memory keeps its data** to **Turn on the automations** | A memory on the Mac (a Postgres database: when one already runs on the Mac, the step asks whether to use it or to install a separate one for Alta beside it), four agents with their own workspaces, the guard that checks every 5 minutes that everything works, and the automations. |
| **The flows engine** | The flows engine (Inngest, on this Mac only), which keeps each run of a flow going step by step. |
| **What the team asks for** and the steps after it | The four agents as a chart of their own, with their model and where they reach the owner (a Telegram bot). |
| **What voice asks for** and the steps after it | A speech model of about 550 MB: voice notes are transcribed on the Mac. |

To install your own agent chart, the steps up to **Give the assistant its name** are enough: they install the runtime, the AI and the chart `alta-os` that agent charts require. The steps after it can wait.

</Step>

<Step title="Look at the System page" id="system">

**System** shows what runs on the Mac, by kind: charts, agents, skills, automations, connections. Each row says its role, where it comes from, whether it is as installed (sync) and whether it works (health). A click opens the details on the right. When something is left to do, its action opens the Setup on that step.

A chart you install with `alta install` appears here as a release. The **Flows** page lists the flows of the Mac and their runs. The **Apps** page lists the apps built on Alta OS, those to come, and how to [add one](#apps). **Alta Company**, the workspace of a team and its agents, is listed there under **Coming soon**, with a link to [its documentation](/company/).

</Step>

</Steps>

## How the alta command finds it

While its server runs, Alta OS writes its address and token to `~/.local/share/alta/server.json`, readable by your user only, and removes the file when it stops. `alta install`, `alta status` and the other commands that need a machine read that file: no `--server`, no token to copy. If the app is not running, they say they cannot reach a server: open Alta OS and run the command again.

## Where it keeps things

| Where | What |
| --- | --- |
| `/Applications/Alta OS.app` | The app. |
| `~/alta_system/alta-os` | The copy of the engine every command runs from. |
| `~/.local/share/alta` | The machine's state: its releases, the charts installed from a folder (`charts/local/`), the server's address while it runs. |
| `~/Library/Logs/Alta OS` | One log per start of the server. **Help > Logs…** in the app's menu opens the folder. |

## Quit and uninstall

Quitting Alta OS (**Alta OS > Quit Alta OS**, or Cmd+Q) stops its server and every program it started: nothing is left running, and `alta` can no longer reach the machine. What the Setup installed (OpenClaw, the agents, the services) keeps running on its own.

To remove the app, quit it and move **Alta OS** from Applications to the Trash. Its folders stay: `~/alta_system/alta-os`, `~/.local/share/alta` and the logs. Delete them by hand only if you want to forget the machine's releases too. To undo what a chart installed, run `alta uninstall` on it while the app is still there.

## From a checkout

To work on Alta OS itself, run the app from a copy of the repository. Node 22.18 or later is needed.

```sh [Terminal]
git clone https://github.com/altasystem-ai/alta.git
cd alta
npm install
npm run app
```

`npm run app` builds the pages and opens the same window. From a checkout, the buttons that change the Mac stay off: each step can be planned and read, not run. To turn them on, on a Mac you are ready to change:

```sh [Terminal]
npm run app -- --actions
```

`npm run app -- --demo` shows a demo machine instead, and reads nothing of yours. A run from a checkout uses the checkout itself: it does not copy the engine to `~/alta_system/alta-os`.

## Add an app {#apps}

An app for Alta OS adds pages of its own to the window, next to Setup, System and Flows. It reads the machine through Alta OS and acts on it with the same plan cards and the same agreement. An app is a folder:

```text
my-app/
  alta-app.json      the manifest: its id, name, summary, version and entries
  icon.svg           its icon (optional)
  view/index.html    its page, built by the app's own build
```

The manifest follows the format [alta.app/0.1](/reference/advanced/specs/alta-app-0.1). `alta lint` checks it with its folder, like a chart:

```sh [Terminal]
alta lint my-app
```

Then, from the checkout, open Alta OS with the app:

```sh [Terminal]
npm run app -- --app=my-app
```

The app appears on the **Apps** page; a click opens its page in the window. `--app` can be given more than once. The built Mac app reads only the apps built into it.

<NextSteps :items="[
  { title: 'Quickstart', text: 'Create a chart and install it on a Mac.', link: '/start/quickstart', kind: 'tutorial' },
  { title: 'Install the CLI', text: 'The alta command, from npm.', link: '/start/install', kind: 'tutorial' },
  { title: 'How Alta works', text: 'From a folder on your disk to an agent on a machine.', link: '/start/how-it-works', kind: 'concept' },
]" />
