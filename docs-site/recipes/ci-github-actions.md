---
title: "Check a repository in GitHub Actions"
type: guide
description: "Run alta lint on every push and pull request, and keep the report when it fails."
---

# Check a repository in GitHub Actions

By the end of this recipe, every push and pull request of the git repository that holds your charts is checked with `alta lint`, so a broken file is seen before it reaches the main branch.

## Solution

Add this workflow to your repository as `.github/workflows/alta-check.yml`:

<!-- example: examples/recipes/github/alta-check.yml -->
```yaml [.github/workflows/alta-check.yml]
(drawn from the example)
```

Push it. Each run shows the same report as `alta lint` on your machine, and the job fails when a file has an error.

## How it works

The job installs `alta` the way [Install the CLI](/start/install) does, then runs `alta lint .`, which finds every content file of the repository: a chart folder, a `.json` with a `schema` field, or a folder an app recognises.

`alta lint` exits with 1 when a file has an error, which fails the job. In that case a second run writes the same report as JSON (`alta.check/1`) and keeps it as an artifact you can download from the run's page.

## Variants

- **Warnings fail too.** Use `alta lint . --strict`.
- **One folder only.** Replace `.` with the folder, for example `alta lint charts/`.
- **A fixed version of the command.** `npm install --global @altasystem/cli@0.11.0` installs that version at every run, whatever is published later.
- **Another CI.** The command of the "Install alta" step and `alta lint .` work in any CI that has Node 20 or later.

<NextSteps :items="[
  { title: 'Publish a chart', text: 'Pin a commit, list it in a charts repository.', link: '/marketplace/publish', kind: 'guide' },
  { title: 'alta lint', text: 'Every option of the command.', link: '/reference/cli/lint', kind: 'reference' },
  { title: 'Errors', text: 'Every problem alta lint reports, with its fix.', link: '/reference/errors', kind: 'reference' },
]" />
