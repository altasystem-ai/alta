---
title: Install Alta OS
type: tutorial
description: "Install the Alta OS app on a Mac: download it, open it, run its Setup one agreed step at a time, and see what runs on the machine. The alta command finds it by itself."
---

# Install Alta OS

Alta OS is the engine that installs, proves and repairs charts on a machine. On a Mac it is one desktop app, **Alta OS**: a window with its own server inside. The `alta` command talks to that server, so you need the app running before you can install a chart.

<Prereqs time="10 minutes, then the Setup at your pace">

- A Mac with Apple silicon (M1 or later).
- macOS 13 or later.

</Prereqs>

<Steps>

<Step title="Download it" id="download">

Download `Alta-OS-0.2.0-arm64.dmg` from the [Alta OS 0.2.0 release](https://github.com/altasystem-ai/alta/releases/tag/v0.2.0) on GitHub. The app is signed with a Developer ID and notarized by Apple.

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

The Setup page prepares the Mac in sections. Each section starts with what it asks for, then shows each step: what it will do, and a button. **Nothing runs before you agree to it.** When macOS needs the account password, it asks in its own window: the app never sees it.

| Section | What it installs |
| --- | --- |
| The assistant | Homebrew, Git, Python and Node; the OpenClaw runtime and its tools; the AI it thinks with (Claude, ChatGPT or a local model with Ollama), with its sign-in; the main agent and the service that keeps it running. |
| Memory and guard | A memory on the Mac (a database and a search index, with local embeddings), four agents with their own workspaces, the guard that checks every 5 minutes that everything works, and the automations. |
| Flows | The flows engine (Inngest, on this Mac only), which keeps each run of a flow going step by step. |
| The team | The four agents as a chart of their own, with their model and where they reach the owner. |
| Voice | A speech model of about 550 MB: voice notes are transcribed on the Mac. |

Charts of kind `agent` need the first sections (the runtime and the chart `alta-os` they install): run the Setup before you install your own agent.

</Step>

<Step title="Look at the System page" id="system">

**System** shows what runs on the Mac, by kind: charts, agents, skills, automations, connections. Each row says its role, where it comes from, whether it is as installed (sync) and whether it works (health). A click opens the details on the right. When something is left to do, its action opens the Setup on that step.

A chart you install with `alta install` appears here as a release. The **Flows** page lists the flows of the Mac and their runs. Apps built on Alta OS appear after these pages, under **Apps**.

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

To work on Alta OS itself, run the app from a copy of the repository. Node 20 or later is needed.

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

<NextSteps :items="[
  { title: 'From Alta OS to your first installed chart', text: 'The whole path, from the app to a chart you change and remove.', link: '/start/developer', kind: 'tutorial' },
  { title: 'Install the CLI', text: 'The alta command, from npm.', link: '/start/install', kind: 'tutorial' },
  { title: 'How Alta works', text: 'From a folder on your disk to an agent on a machine.', link: '/start/how-it-works', kind: 'concept' },
]" />
