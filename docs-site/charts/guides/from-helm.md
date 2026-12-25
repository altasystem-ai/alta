---
title: Migrate from Helm
type: guide
description: "Read an Agent Chart with what you know from Helm: each Helm file, field and command next to its counterpart in alta, and what differs."
---

# Migrate from Helm

By the end of this page, you can map what you know from Helm to Agent Charts: each file, field and command is next to its counterpart, with what differs. A chart plus the owner's values gives a running agent; a release is a chart installed on a machine, with revisions.

There is no converter for a Helm chart: an Agent Chart has no templates. The first three commands are Helm's `create`, `lint` and `template`, and need only Node 20 and the [CLI](/start/install):

```sh [Terminal]
alta chart new my-agent --kind agent
alta lint my-agent
alta template my-agent
```

`alta lint` ends with `1 checked, 0 errors, 0 warnings`, and `alta template` prints the install plan. Nothing is installed.

## Files and fields

| Helm | Agent Chart | Difference |
|---|---|---|
| `Chart.yaml` | `chart.json` | JSON, one file |
| `values.yaml` + schema | `questions` | typed, asked at install, never a secret |
| templates | none | an answer is used by the name of its question; the steps are worked out by the engine |
| `dependencies` | `requires.charts`, in the engine's extension | one version installed at a time |
| hooks, Jobs | the steps worked out, and `parts` in the engine's extension | each one plans, applies, checks; its plan card comes before it runs |
| readiness / liveness probes | the proofs worked out, and `checks` | read only; when a check fails, a repair of the class `safe` runs and is reported, any other is asked |
| controllers reconcile | the guard loop | runs repairs of a closed list of kinds only; `alta repairs policy ask` makes it ask before each one |
| RBAC | `tools`, `deny` | shown before install; a version that asks for more asks again |
| requests / limits | `resources` | requests only |

## Commands

| Helm | alta | Difference |
|---|---|---|
| `helm create` | `alta chart new` | one skeleton per kind: agent, team, module, skill, content |
| `helm lint` | `alta lint` | the same rules as the engine |
| `helm package` | `alta package` | prints the digest a published version is pinned to |
| `helm template` | `alta template` | prints the install plan, not rendered files |
| `helm install` / `upgrade` / `uninstall` | `alta install` / `alta upgrade` / `alta uninstall` | prints the plan; `--yes` runs it |
| `helm list` / `status` | `alta status` | each release, as installed or not, working or not |
| `helm rollback` / `history` | `alta rollback` / `alta status --history` | goes back to a revision kept on this machine; `alta upgrade` skips a release pinned with `alta chart pin` |
| `helm show` | `alta chart inspect` | reads a chart without installing it, with its risk level |
| `helm repo add` / `list` / `update` / `remove` | `alta repo add` / `list` / `update` / `remove` | the index is checked with the repository's public key (`--key`) |
| `helm search repo` | `alta search` | reads the cached indexes, nothing from the network |
| `helm pull` | `alta pull` | checks the archive and the digest against the index, then lints |
| `helm repo index` | `alta repo index`, `alta repo sign` | builds the index of a charts repository, then signs it |
| `helm verify` | `alta verify` | checks offline that an attestation signed this digest, and who signed it |

`install`, `upgrade`, `rollback`, `uninstall` and `status` talk to Alta OS on the machine: [Install a chart on a Mac](/start/first-install). `chart new`, `lint`, `template` and `package` need no Alta OS.

## What differs

- **A change is a plan first.** `alta install`, `upgrade`, `rollback` and `uninstall` print the plan; with `--yes`, each step runs in order.
- **A step is done when the machine proves it**, not when a program exits: every step that writes has a read-only proof.
- **Secrets never pass through the chart.** A question never asks for a secret; a key is typed at its own step and goes to the program that needs it.
- **Nothing in a chart runs as code.** A step names an executor of a closed list that lives in the engine.

Helm is a project of the Cloud Native Computing Foundation; Alta OS is not affiliated with it.

<NextSteps :items="[
  { title: 'Quickstart', text: 'Create, check and package a first chart.', link: '/start/quickstart', kind: 'tutorial' },
  { title: 'Anatomy of a chart', text: 'Every field, on one page.', link: '/charts/concepts/anatomy', kind: 'concept' },
  { title: 'If you know Kubernetes', text: 'The whole system in Kubernetes words, and where the comparison stops.', link: '/start/kubernetes', kind: 'concept' },
]" />
