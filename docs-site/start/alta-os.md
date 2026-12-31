---
title: Install Alta OS
type: tutorial
description: "Install the Alta OS app on a Mac: download it, open it, run its Setup, and see what runs on the machine. The alta command finds it by itself."
---

# Install Alta OS

By the end of this page, the Alta OS app runs on your Mac, its Setup is done, and the `alta` command finds it.

Alta OS is the engine that installs, proves and repairs charts on a machine. On a Mac it is one desktop app, **Alta OS**: a window with its own server inside. The `alta` command talks to that server, so the app must be running before a chart is installed.

<Prereqs time="10 minutes, then the Setup: 20 minutes to 1 hour">

- A Mac with Apple silicon (M1 or later).
- macOS 13 or later. The OpenClaw app is added on macOS 26.2 or later; before that, its command and its Gateway do the
  work without it.

</Prereqs>

<Steps>

<Step title="Download it" id="download">

Check first that the Mac can run it:

```sh [Terminal]
uname -m
sw_vers -productVersion
```

The first line must say `arm64` (Apple silicon), the second 13 or later.

Then download the `.dmg` of the [latest release](https://github.com/altasystem-ai/alta/releases/latest) on GitHub. The app is signed with a Developer ID and notarized by Apple.

</Step>

<Step title="Move it to Applications" id="move-it">

Open the DMG and drag **Alta OS** onto the **Applications** folder. Eject the DMG.

</Step>

<Step title="Open it" id="open-it">

Open **Alta OS** from Applications or Launchpad. On its first start, the app:

1. copies the engine it carries to `~/alta_system/alta-os`. Every engine command runs from that copy, never from inside the app. A folder already there that the app did not make (a checkout of your own, for example) is used as it is and never touched;
2. starts its server on `127.0.0.1`, on a free port, with a fresh token;
3. opens its window on the **Setup** page, the only page of the menu until the Setup is finished.

If macOS still refuses to open it, open **System Settings > Privacy & Security** and click **Open Anyway** next to Alta OS.

</Step>

<Step title="Run the Setup" id="setup">

**Start** begins the Setup: a few questions, then one install.

| Screen | What it asks |
| --- | --- |
| Which agent should run on this Mac? | OpenClaw today. The others, Hermes first, are announced as **Soon**. |
| Which AI should it think with? | A Claude subscription, a ChatGPT subscription, or a model that runs on the Mac with Ollama, with nothing to sign in to. The sign-in comes right after the answer, in the browser; Claude Code or Codex, which makes it, is downloaded first when it is missing. |
| Choose its memory | gbrain, and where its search works: on the Mac (proposed from 16 GB of memory) or online with an OpenAI or Voyage AI key, asked right after. With OpenAI, a switch adds the ranking of the results by Voyage AI, off by default. When a Postgres database already runs on the Mac, the screen asks whether to use it or to install a separate one. |
| Time for introductions | The name of the agent, and the name it calls its owner. |
| Ready to install | Every program by name, with its size and how long it takes. Voice messages, Google Chrome and Obsidian, and Tailscale have a switch. |

**Install** agrees to the whole list. The install then goes on by itself and shows how far it is. It stops only when something is needed, and says what: most often the password of the Mac, which macOS asks in its own window (the app never sees it). When the window is in the background, a notification says so.

A step that fails is tried again by itself three times, then waits with a **Try now** button. **Show the details** gives what each program wrote. The app can be quit during the install: it goes on from the same place the next time.

At the end, the button **Say hello to**, followed by the agent's name, opens a conversation with the agent in the browser. On the same page, **Connect Telegram, WhatsApp, Slack or Discord** opens **Channels**, in Settings, to write to the agent from a phone.

</Step>

<Step title="Look at the menu and Settings" id="settings">

While the Setup is not finished, the menu holds only **Setup**. Once it is, Setup leaves the menu and the window opens on **Home**: the sessions that wait for an answer, the decisions that wait, the sessions that run, the latest activity, and a field to start a session. The menu then lists **New session**, **Home**, **Dashboards**, **Automations** (what the agents do on their own, the time each one runs, as a list or over the days of a week, and a form to make one, in the workspace or in a project), **Memory**, **Team**, the most recent projects and sessions of the workspace shown, as many as the window has room for, and at the foot **Settings**, with a badge that counts what is left to do. Each part has its pages as tabs at the top: **Scheduled** and **Flows** in Automations, the documents of the workspace in Memory, **Agents**, **Skills** and **Add** (the charts) in Team. **Settings** has seven:

| Page | What it shows |
| --- | --- |
| To do | What is left to do, each with a button that opens the Setup on that step; the four settings at a glance; how many agents, charts and objects run, with a link to every object. |
| Channels | The messaging apps the agents are in (Telegram, WhatsApp, Slack, Discord), connected or available. The agents read the messages sent to them there, and answer. |
| Notifications | When a message alerts. The agents always write in their channels; the mode in progress says what alerts at once, what waits for the next brief, and at which hours the briefs come. **Normal**, **Deep focus**, **Holidays** and **Offline** are ready, others can be composed, and a week can hold them. What matters is written in plain words, with exact rules when needed; each message shows why it alerted or not, and can be corrected. When no model can judge a message, it alerts, and the page says so. A mode can name who takes first what matters, one after the other: an agent, then a person in a Telegram group, who answers with a button and only gets what may be passed on to them. Settled in time, it waits for the brief with what was done; if not, it alerts. Telegram and Discord receive the others without a sound; WhatsApp and Slack cannot. The alerts and the briefs go to the alert channel of This Mac: without one, everything alerts. The mode in progress is always in the menu, above the workspace. |
| Sources | What the agents read and where they send what they make (mail and calendar, a tablet, a drive), with **Read** and **Send**. |
| Accounts | The AIs the agents think, speak and listen with: on the left, those connected and those available; on the right, the one picked, with its accounts in their order of use. |
| This Mac | The version of Alta OS and its updates, the language, how the guard repairs and where it sends alerts, what the server may do, the [backup](#backup), the [restart after a power cut](#power-cut), and the first install with a link to its steps. |
| Apps | The apps built on Alta OS, those to come, and how to [add one](#apps). |

On Channels, Sources and Accounts, each row says its state, whether it was set at setup, by hand or brought by a chart, and which charts use it. A row that a chart brings opens that chart (**Manage**), or the drawer that adds it (**Connect**). **Add a source** and **Add an account** list what the Mac can still take, each with what adds it.

An AI can hold several accounts, such as two Claude subscriptions. **Add another … account** adds one, and the arrows set the order. The agents use the first; when it reaches its limit, they switch to the next and the task goes on, then they come back to the first as soon as its limit resets. This needs a runtime that keeps several accounts: OpenClaw does, Hermes Agent does not.

**Use** on a provider in **Add an account**, or **Change** on a line of **Which does what** on This Mac (the parts of the Mac: a local model, a browser, a database), opens a drawer: the providers the Mac can take (those it cannot are greyed with why, the current one marked), then what changes: the agents that follow the default, those that keep their own, and where what they are asked now goes. One button applies the change; each of those agents then gets a new revision with the new provider, and a provider not connected yet is connected right after. The same from a terminal: `alta system bind mind gemini` shows the plan, `--yes` applies it. **Change** on an agent of **An agent on its own** opens that chart's own change. A source another chart still uses cannot be removed: its page says which charts use it.

**Add**, in Team, has three tabs: **Discover** (what can be added), **Added** (what is on the Mac, with its state) and **Updates** (a newer version waiting). Each card says what the chart uses: a ticked name is already connected in Settings, a dashed one is connected while adding the chart, then stays in Settings. The drawer that adds a chart says the same under **What it uses**, before its one button.

**See everything, object by object** on To do lists what runs on the Mac by kind: charts, agents, skills, automations, connections. Each row says its role, where it comes from, whether it is as installed (sync) and whether it works (health). A click opens the details on the right.

A chart you install with `alta install` appears here as a release. **Flows**, in Automations, lists the flows of the Mac and their runs. **Apps**, in Settings, lists the apps built on Alta OS, those to come, and how to [add one](#apps). **Alta Company**, the workspace of a team and its agents, is listed there under **Coming soon**, with a link to [its documentation](/company/).

</Step>

</Steps>

## How the alta command finds it

While its server runs, Alta OS writes its address and token to `~/.local/share/alta/server.json`, readable by your user only, and removes the file when it stops. `alta install`, `alta status` and the other commands that need a machine read that file: no `--server`, no token to copy. To check that `alta` finds the app:

```sh [Terminal]
alta status
```

The first line says when the machine was last read. If the app is not running, the command says `no server of this machine is running`: open Alta OS and run it again.

## Where it keeps things

| Where | What |
| --- | --- |
| `/Applications/Alta OS.app` | The app. |
| `~/alta_system/alta-os` | The copy of the engine every command runs from. |
| `~/.local/share/alta` | The machine's state: its releases, the charts installed from a folder (`charts/local/`), the server's address while it runs. |
| `~/Library/Logs/Alta OS` | One log per start of the server. **Help > Logs…** in the app's menu opens the folder. |

## Backup {#backup}

A disk plugged into the Mac is enough. **Settings > This Mac > Backup** lists the disks that can hold it: **Use** one, and Alta OS makes a password in the Mac's Keychain, creates one folder on the disk, and backs up every night at 1 am. Nothing on the disk is erased.

The backup holds the memory, the settings and the databases of Alta OS, encrypted. The section says how old the last one is, whether the disk is plugged in, and whether a restore was tested, which happens each Friday. **Back up now** and **Test now** do either at once, and **Turn off** stops the one of every night.

The password is the only way to read the backup: a copy belongs in a password manager, away from this Mac. In the Keychain Access app, it is named `alta-backup-restic`.

## Restart after a power cut {#power-cut}

Optional. A Mac that stays on all day for its agents can come back by itself after a power cut. **Settings > This Mac > Restart after a power cut** shows four settings of macOS as they are now, and opens the right place to change each one:

| Setting | Wanted | Where it is changed |
| --- | --- | --- |
| Start after a power failure | On | System Settings, **Energy**. A laptop does not have it: it goes on with its battery. |
| FileVault | Off | System Settings, **Privacy & Security**. While it is on, the Mac waits for a password at startup, before anything opens. |
| Automatic login | On, for the account of the agents | System Settings, **Users & Groups**. macOS offers it once FileVault is off. |
| Alta OS opens at login | On | The button **Turn on**, on the page. |

System Settings asks for the password of the Mac itself. Alta OS never asks for it and never sees it.

::: warning
With FileVault off, anyone who has the Mac in hand can read what it holds. With automatic login, whoever turns it on is in the session. Choose it for a Mac that stays in a safe place, not for a laptop that travels.
:::

No other app has to open at login: the agents run on their own as soon as the session is open. Alta OS adds its page and the tools it gives them.

### Hold the updates of macOS {#macos-updates}

A new version of macOS can install itself and restart the Mac at any hour. Just below, **Updates of macOS** holds the new versions until a person installs them, or leaves them to macOS again. macOS asks for the password of an administrator in its own window. The security fixes stay automatic either way. On a Mac where nobody ever chose, macOS writes nothing to read: the page says **Not known**.

While they are held, install them by hand from time to time, in System Settings, **General > Software Update**.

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

An app for Alta OS adds pages of its own to the window. It reads the machine through Alta OS and acts on it with the same plan cards. An app is a folder:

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

The app appears in Settings, on the **Apps** tab; a click opens its page in the window. `--app` can be given more than once. The built Mac app reads only the apps built into it.

<NextSteps :items="[
  { title: 'Quickstart', text: 'A first chart in 5 minutes, with the CLI alone.', link: '/start/quickstart', kind: 'tutorial' },
  { title: 'Install a chart on a Mac', text: 'Install the chart of the Quickstart through the app.', link: '/start/first-install', kind: 'tutorial' },
  { title: 'How Alta works', text: 'From a folder on your disk to an agent on a machine.', link: '/start/how-it-works', kind: 'concept' },
]" />
