---
title: "Check a repository in GitHub Actions"
type: guide
description: "Run alta lint on every push and pull request, and keep the report when it fails."
---

# Check a repository in GitHub Actions

You keep your packs in a git repository and want every push and pull request checked, so a broken file never reaches the main branch.

## Solution

Add this workflow to your repository as `.github/workflows/alta-check.yml`:

<!-- example: examples/recipes/github/alta-check.yml -->
```yaml [.github/workflows/alta-check.yml]
(drawn from the example)
```

Push it. Each run shows the same report as `alta lint` on your machine, and the job fails on the first error.

## How it works

The job installs `alta` the way [Install the CLI](/start/install) does, then runs `alta lint .`, which finds every content file of the repository (a chart folder, a `.json` with a `schema` field, or a folder an app recognises). `alta lint` exits with 1 when a file has a problem, which fails the job. When it fails, a second run writes the same report as JSON (`alta.check/1`) and keeps it as an artifact you can download from the run's page.

## Variants

- **Warnings fail too.** Use `alta lint . --strict`.
- **One folder only.** Replace `.` with the folder, for example `alta lint charts/`.
- **Another CI.** The three commands of the "Install alta" step and `alta lint .` work in any CI that has Node 20 and git.

<NextSteps :items="[
  { title: 'Publish a chart', text: 'Pin a commit, list it in a charts repository.', link: '/marketplace/publish', kind: 'guide' },
  { title: 'alta lint', text: 'Every option of the command.', link: '/reference/cli/lint', kind: 'reference' },
  { title: 'Errors', text: 'Every problem alta lint reports, with its fix.', link: '/reference/errors', kind: 'reference' },
]" />
