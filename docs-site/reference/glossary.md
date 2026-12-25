---
title: Glossary
type: reference
description: "The words of Agent Charts and Alta OS, one or two exact sentences each, with a link to the page that explains it."
---

# Glossary

The words these docs use, in alphabetical order. Each entry says what the word means here and links to the page that explains it.

### Adapter {#adapter}

The code that turns what a chart asks into the commands of one runtime. Adapters form a closed list; today it has two, `openclaw` and `hermes`. See [Runtimes](/runtimes/).

### Agent {#agent}

An entry of a chart's `agents` and its text files. It lists the tools it may use, and never names a provider. See [How it fits together](/charts/concepts/overview).

### Agent Chart {#agent-chart}

A versioned folder, `chart.json` and the files it names, that packages what a person installs on their own machine: an agent, a team, a module, a skill or data for an app. A chart is data: installing it runs none of its files. What it brings that runs afterwards (the scripts of a flow, an MCP server it names) is on the plan the owner agrees to. See [Anatomy of a chart](/charts/concepts/anatomy).

### Automation {#automation}

A schedule, an agent and a prompt: "every evening at six, do this". See [How it fits together](/charts/concepts/overview).

### Badge {#badge}

A badge says who stands behind a chart and who checked it: Official, Verified or Community, for example. No badge says "safe". See [Badges](/marketplace/badges).

### Bundle {#bundle}

A chart of kind `bundle`: a list of 2 to 12 published charts installed together in a space after one consent, each as its own instance. It adds nothing of its own, and a store shows it as a pack. See [Bundle a whole service](/charts/guides/bundle).

### Capability {#capability}

What the owner's server must allow for a chart: `install`, `setup`, `ask`. It is worked out from the steps of the chart, never written. A runtime has capabilities too: what a chart may ask of it, from a closed list. See [Trust](/charts/concepts/trust) and [Runtimes](/runtimes/).

### Channel {#channel}

The kind of need for where an agent writes to its owner. The owner binds it to a provider: Telegram, WhatsApp, Slack, Discord or the local inbox. See [Needs](/charts/concepts/needs).

### chart.json {#chart-json}

The one file of a chart that the engine reads as structure. The other files are text given to an agent or data for an app, never code the engine runs. See the [Agent Chart reference](/reference/standards/chart).

### Charts repository {#charts-repository}

A place that serves an index of charts over https. Anyone can host one; the store is one of them. See [How the store works](/marketplace/).

### Check type {#check-type}

One of the read-only checks a proof can name, from a closed list. A check only reads the machine and never returns a value it read. See [Check types](/reference/standards/checks).

### Closed list {#closed-list}

The only values a field can name: the executors, the check types, the repair kinds, the providers. A closed list lives in code and grows with the standard, never from a chart. See [Closed lists](/reference/standards/closed-lists).

### Condition {#condition}

The state of one thing on the machine, said with one of ten words. A part, a sign-in, a proof and a whole release use the same ten, each with a reason. See [Conditions](/charts/concepts/conditions).

### Connector {#connector}

A chart that only connects the machine to something of the owner's, such as a mail box, a tablet or a drive, for the other charts to use. It says so with one field, `connects`. See [Make a connector chart](/charts/guides/connector).

### Dependency {#dependency}

A chart that must be on the machine before another one: the base system, a module an agent uses. A chart lists them in `requires`, with version ranges. See [Dependencies](/charts/concepts/dependencies).

### Digest {#digest}

The sha256 that identifies the files of a chart's folder; `alta package` prints it as the tree digest. A repository's index and a release record carry it: a changed file is a different chart. See [Compute a chart's digest](/recipes/chart-digest).

### Event {#event}

A named fact a chart says, `chart.<chart id>.<name>`. The chart declares its names and the machine refuses the others. See [How it fits together](/charts/concepts/overview).

### Executor {#executor}

An action a part can name, from a closed list: a fixed command the engine knows. It shows a plan card and runs only after the owner agrees. See [Executors](/reference/standards/executors).

### Flow {#flow}

Work that goes through steps done by agents, scripts and people. A flow starts by hand, on an event or at a time. See [Ship flows and triggers](/charts/guides/ship-flows).

### Grant {#grant}

The owner's standing yes for one repair of one chart. It lasts until the owner revokes it, and it is void when a new version changes that repair. See [Repairs and standing grants](/charts/concepts/repairs).

### Index {#index}

The file a charts repository serves, `index.json`: every version of every chart, with its digest, what it needs online and its review status. See [How the store works](/marketplace/).

### Kind {#kind}

What a chart installs, from a closed list of nine: `agent`, `team`, `module`, `package`, `skill`, `system`, `runtime`, `content`, `bundle`. It is worked out from what the chart holds, for most charts. See [Anatomy of a chart](/charts/concepts/anatomy#kinds).

### Locality {#locality}

One word that says how much a chart needs the network once installed: `local`, `local-first` or `cloud`. It is worked out from what the chart uses. It describes run time: installing may still download something. See [Locality and online services](/charts/concepts/locality).

### Model {#mind}

The kind of need for the AI an agent thinks with. A chart says what the model must be able to do, never which provider; the owner chooses it, for example to a Claude subscription or to a model on the machine. See [Needs](/charts/concepts/needs).

### Module {#module}

A kind of chart that adds a capability around the agents: scheduled jobs, skills, files. It has no agent of its own. See [Package a module](/charts/guides/module).

### Need {#need}

What a chart needs, named by kind (a model, a channel, a browser) instead of by product. The owner binds each kind to a provider once, and every chart installed reuses that choice. See [Needs](/charts/concepts/needs).

### Online service {#online-service}

A service a chart talks to over the network. A chart lists each one in `external.services`, in the engine's extension: who, why, whether an account is needed, and what leaves the machine. See [Locality and online services](/charts/concepts/locality).

### Owner {#owner}

The person whose machine a chart is installed on. The owner answers the questions, binds the needs and agrees to the plan before anything changes. See [How Alta works](/start/how-it-works).

### Part {#part}

One change on the machine: create an agent, turn on an automation, install a program. Most are worked out by the engine; a chart may add its own. A part names an executor, and is proven and undone on its own. See [Parts](/charts/concepts/parts).

### Permission {#permission}

What an agent may do: the tools it may use or never use, the channels it may write on. `deny` always wins. See [Trust](/charts/concepts/trust).

### Plan {#plan}

What an install would do, in order: the sign-ins, each part with its undo, the proofs, the repairs. `alta template` and `alta install` print it, and nothing changes before the owner agrees. See [`alta template`](/reference/cli/template).

### Plan card {#plan-card}

What one run would do, shown before anything is written: the title, what gets installed or changed, the cost, the details. An executor runs only after the owner agrees to its plan card. See [`alta-plan-card`](/ui/components/plan-card).

### Project {#project}

A folder of the owner's, under git, that one space works on. A chart installed once per project goes into one. See [`alta project`](/reference/cli/project).

### Proof {#proof}

A read-only check the machine runs, with a role: `installed`, `ready` or `alive`. A part is done, and a chart works, only when a check read on the machine says so. See [Proofs](/charts/concepts/proofs).

### Provider {#provider}

What a need is bound to: Claude for a model, Telegram for a channel. The providers form a closed table: a chart cannot add one. See [Needs](/charts/concepts/needs).

### Publisher {#publisher}

Who publishes a chart in a charts repository, under the id made from its author's name. The index gives each publisher a tier: `official`, `verified` or `community`. See [Publish a chart](/marketplace/publish).

### Question {#value}

What a chart asks its owner: at what time, which folder. It never asks for a secret, and the answer is kept with the release. See [Questions](/charts/concepts/values).

### Release {#release}

The record of an installed chart on a machine: its version, its answers, its conditions. `alta status` shows each release. See [`alta status`](/reference/cli/status).

### Repair {#repair}

A named fix from a closed list of kinds, tied to an `alive` proof. Under the machine's default policy, a repair of the class `safe` runs by itself and is reported; every other repair is asked. See [Repairs and standing grants](/charts/concepts/repairs).

### Revision {#revision}

One numbered state of a release. An install is revision 1; an upgrade, a rollback or a change of provider makes a new one, and `alta status --history` lists them. See [`alta status`](/reference/cli/status).

### Risk {#risk}

A level computed from what a chart names, never declared: `low`, `medium` or `high`, with each reason in words. It is never the word "safe". See [Trust](/charts/concepts/trust).

### Runtime {#runtime}

The program that keeps agents alive on the machine: it holds their workspaces, runs their schedules, talks on their channels and enforces their tools. A chart never names one. See [Runtimes](/runtimes/).

### Sign-in {#sign-in}

An account or a device a chart connects, proven by a read-only check. "Connected" is a check the machine reads, never a box the owner ticks. See [Sign-ins](/charts/concepts/sign-ins).

### Skill {#skill}

Know-how an agent reuses: a `SKILL.md` shipped with a chart, or a pinned reference. The runtime installs it and gives it to an agent. See [How it fits together](/charts/concepts/overview).

### Source {#source}

Where a published chart comes from: a git repository, one full commit and the tree digest. Never a branch. See [Trust](/charts/concepts/trust).

### Space {#space}

A named partition of a machine, with its own chart instances, its connections and its place to talk. A machine holds one or more, and the owner names them. See [Install an agent in a space](/charts/guides/spaces).

### Store {#store}

The public listing of charts, at `registry.altasystem.ai`. On a machine it is the charts repository named `alta`, which `alta` knows from the start. See [How the store works](/marketplace/).

### Team {#team}

A kind of chart that installs several agents that work together. See [Anatomy of a chart](/charts/concepts/anatomy#kinds).

### Widening {#widening}

An upgrade that asks for more: a capability, a tool, a channel, a sign-in, a repair, an online service, an MCP server or a need. It always shows the first step of the install again and is never applied in the background. See [Trust](/charts/concepts/trust).
