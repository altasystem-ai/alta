---
title: "Every component"
type: "reference"
description: "The elements of @altasystem/ui, generated from the library's manifest. Each one is a Custom Element in the light DOM: style it with data-aui, data-state and data-part."
---

# Every component

The elements of `@altasystem/ui`, generated from the library's manifest. Each one is a Custom Element in the light DOM: style it with `data-aui`, `data-state` and `data-part`.

| Component | Tag | What it is |
|---|---|---|
| [provider](/ui/components/provider) | `<alta-provider>` | Gives everything inside it a client, a language, a theme, a colour scheme and motion. Has no look. |
| [plan-card](/ui/components/plan-card) | `<alta-plan-card>` | What a run would do, before anything is written: the title, what gets installed or changed, the cost, the details folded away. |
| [agreement](/ui/components/agreement) | `<alta-agreement>` | The owner's yes to a plan, with what it asks for (a capability, a permission, a sign-in). Nothing runs before it. |
| [run-progress](/ui/components/run-progress) | `<alta-run-progress>` | A run going, then how it ended: a progress line, the last activity in words, stop, the log folded, the failure lines. |
| [proof-badge](/ui/components/proof-badge) | `<alta-proof-badge>` | What the machine proves about a step: checking, passed, failed, or taken on your word. |
| [condition](/ui/components/condition) | `<alta-condition>` | The state of an installed chart (ready, drifted, repairing, failed…), as a dot, a tag or a line. |
| [secret-field](/ui/components/secret-field) | `<alta-secret-field>` | A password field the page cannot read: the value goes only to the owner's server, once, and is cleared. |
| [choice-group](/ui/components/choice-group) | `<alta-choice-group>` | One answer among a few, each with what it needs of the machine; an option the machine cannot take is greyed with its reason. |
| [resource-gate](/ui/components/resource-gate) | `<alta-resource-gate>` | What a step needs of the machine (memory, disk, chip), as a sentence or chips. |
| [values-form](/ui/components/values-form) | `<alta-values-form>` | The values a run needs (a name, a time zone, a key), checked as they are typed. |
| [signin](/ui/components/signin) | `<alta-signin>` | A sign-in with a tool: a link, a device code, an e-mail, a secret, or the tool's own window. |
| [step-chain](/ui/components/step-chain) | `<alta-step-chain>` | The steps of a list in order (an install plan, a flow): the one to do now open, those done folded, those to come shown but closed. The step's line is said by a speaker, with a name and a picture (`<alta-narrator-line>`); `line="plain"` says it as a plain sentence. |
| [setup](/ui/components/setup) | `<alta-setup>` | The whole setup of a machine as a few screens: its questions, what will be installed and the one agreement, the install with its progress, then the end. Beside them, a card of the agent fills in with each answer. It plays the `screens` of a guide. |
| [terminal](/ui/components/terminal) | `<alta-terminal>` | What a run does, as a terminal shows it: the exact command with Copy, then its output as it arrives, secrets masked. Folded by default. |
| [system-list](/ui/components/system-list) | `<alta-system-list>` | What runs on this machine (provisional): tabs by kind with their counts, rows grouped to do, installed, available and outside any chart, each with its sync and health; one drawer on a click. |
| [system-drawer](/ui/components/system-drawer) | `<alta-system-drawer>` | The one drawer of the System view (provisional): a chart or an object, its sync and health with the reason, its last repair, its action, and links to where it comes from and what it holds. |
| [connection-list](/ui/components/connection-list) | `<alta-connection-list>` | The connections of a machine of one kind (provisional): its channels, sources or accounts, connected then available, each with what it is used for, its state, who set it up, who uses it and its one action. |
| [flow-list](/ui/components/flow-list) | `<alta-flow-list>` | The flows installed on a machine: what waits for an answer first, then each flow with its steps, its last run and a start button. |
| [run-list](/ui/components/run-list) | `<alta-run-list>` | A flow's runs, one row each: state, title, started, duration, steps done, who it waits for, engine. |
| [flow-header](/ui/components/flow-header) | `<alta-flow-header>` | The head of a flow's page: the way back, its title and version, its summary, the start button, its problems and files to approve. |
| [run-header](/ui/components/run-header) | `<alta-run-header>` | The head of a run's page: the way back, its title and state, one line of facts, the engine's page and cancel, the steps done. |
| [flow-step](/ui/components/flow-step) | `<alta-flow-step>` | The panel of one step: who does it and its code, or with a run each item's state, comments, files and the answer form. |
| [flow-start](/ui/components/flow-start) | `<alta-flow-start>` | The form that starts a run from the flow's inputs, with the files to read and approve first. |
| [chart-catalog](/ui/components/chart-catalog) | `<alta-chart-catalog>` |  |
| [chart-preview](/ui/components/chart-preview) | `<alta-chart-preview>` |  |
| [chart-detail](/ui/components/chart-detail) | `<alta-chart-detail>` |  |
