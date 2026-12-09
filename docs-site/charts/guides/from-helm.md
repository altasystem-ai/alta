---
title: Coming from Helm
type: guide
description: "Agent Charts take Helm's idea, a package plus your values gives a running system, to agents on a person's own machine. The same ideas, side by side, and the differences."
---

# Coming from Helm

Helm is a project of the Cloud Native Computing Foundation; Alta OS is not affiliated with it.

If you know Helm, you already know most of this. A chart plus the owner's values gives a running agent; a release is a chart installed on a machine, with revisions.

| Helm | Agent Chart | Difference |
|---|---|---|
| `Chart.yaml` | `chart.json` | JSON, one file |
| `values.yaml` + schema | `values` | typed, asked at install, never a secret |
| templates | none | values are referenced by name; logic lives in the closed list of actions |
| `dependencies` | `requires.charts` | one version installed at a time |
| hooks, Jobs | `parts` | each one plans, applies, checks; apply waits for a yes |
| readiness / liveness probes | `proofs.ready` / `proofs.alive` | read only; a failed `alive` asks, or runs a repair the owner allowed |
| controllers reconcile | the guard loop | only repairs the owner allowed, one by one |
| RBAC | `capabilities`, `permissions` | shown before install; a version that asks for more asks again |
| `helm create` | `alta chart new` | |
| `helm lint` | `alta lint` | the same rules as the engine |
| `helm package` | `alta package` | prints the digest a published chart pins |
| `helm template` | `alta template` | |
| `helm install` / `upgrade` / `uninstall` | `alta install` / `alta upgrade` / `alta uninstall` | prints the plan; `--yes` runs it |
| `helm list` / `status` | `alta status` | |
| `helm repo add` / `list` / `update` / `search` | `alta repo add` / `list` / `update`, `alta search` | the index is checked with the repository's public key (`--key`) |
| `helm pull` | `alta pull` | checks the archive and the digest against the index, then lints |
| `helm rollback` / `history` | `alta rollback` / `alta status --history` | goes back to a revision kept on this machine; a pinned release (`alta chart pin`) is never changed |
| `helm show` | `alta chart inspect` | reads a chart without installing it, with its risk level |
| requests / limits | `resources` | requests only |

## What is new

- **Nothing runs by itself.** Every change shows its plan first, and runs only after the owner's yes.
- **A step is done when the machine proves it**, not when a program exits.
- **Secrets never pass through the chart.** They go from the owner's page to the program that needs them.

<NextSteps :items="[
  { title: 'Your first chart in 5 minutes', text: 'Create, lint, package, install.', link: '/charts/quickstart', kind: 'guide' },
  { title: 'Anatomy of a chart', text: 'Every section, on one page.', link: '/charts/concepts/anatomy', kind: 'concept' },
  { title: 'If you know Kubernetes', text: 'The whole system in Kubernetes words, and where the comparison stops.', link: '/start/kubernetes', kind: 'concept' },
]" />
