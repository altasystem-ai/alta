---
title: "Validate in CI"
type: guide
split: true
aside: false
description: "Run alta lint on every push and pull request, fail the build on a problem, and keep the report as JSON."
---

# Validate in CI

You add one workflow file to your content repository: every push and every pull request runs `alta lint`, the build fails on the first problem, and the full report is kept as JSON for your tools. It is the same check as on your machine, so what passes there passes here.

<Prereqs time="10 minutes">

- A repository with content that passes `alta lint`, for example the pack of the [quickstart](/quickstart).
- GitHub Actions on that repository. Any other CI works the same way: it runs the same commands.

</Prereqs>

<Steps>

<Step title="Check the repository as the CI will" id="strict">

Run the check from the root of your repository. `.` checks every content file below it: each `.json` with a `"schema"`, and each universe folder. `--strict` makes a warning fail too, so nothing slips into the main branch half done.

<template #code>

```sh [Terminal]
alta lint . --strict
```

```text [Output]
ok   my-pack/quests.json (quests)
1 checked, 0 errors, 0 warnings
```

</template>
</Step>

<Step title="Read the JSON report" id="json">

`--json` prints the report in the `alta.check/1` format: `ok`, then each file with its `problems` and `warnings`. A problem gives the `field`, the `rule` (its section on the [errors page](https://docs.altasystem.ai/reference/errors)), the `message`, and where it is in `context`. The exit code says the verdict: `0` ok, `1` problems found, `2` bad usage.

<template #code>

```sh [Terminal]
alta lint . --json
```

```text [Output (shape)]
{
  "schema": "alta.check/1",
  "ok": false,
  "files": [
    {
      "path": "my-pack/quests.json",
      "kind": "quests",
      "ok": false,
      "problems": [
        {
          "level": "error",
          "field": "quests[0].steps[0].kind",
          "rule": "step.kind",
          "message": "…",
          "guide": "https://docs.altasystem.ai/world/reference/specs/alta-game-0.3",
          "docs": "https://docs.altasystem.ai/reference/errors#step-kind",
          "context": { "where": "step read of core.my-pack.welcome", "hint": "the step kinds here: manual, choice, check, action, command, link, mission" }
        }
      ],
      "warnings": []
    }
  ],
  "skipped": []
}
```

</template>
</Step>

<Step title="Add the workflow" id="workflow">

Save this file as `.github/workflows/alta-check.yml`. It installs the `alta` command from npm and gets a copy of the Alta repository, which `ALTA_ROOT` points to: the check needs the game to know its branches, its quests and its words. Without it, `alta lint` warns `env.game`, and `--strict` fails. The copy sits in `.alta`, a hidden folder, so the check does not read it as your content. The job then runs the strict check (the step that fails the build), then keeps the JSON report as a build artifact, even when the check failed.

<template #code>

<!-- example: examples/ci/alta-check.yml -->
```yaml [.github/workflows/alta-check.yml]
(drawn from the example)
```

</template>
</Step>

<Step title="Push, and read the result" id="push">

Push the workflow. On every push and pull request, the job runs; a red job prints each problem with its file, its field, how to fix it and the link to its rule. The `alta-check` artifact holds the JSON report.

<template #code>

```sh [Terminal]
git add .github/workflows/alta-check.yml
git commit -m "Check the content on every push"
git push
```

</template>
</Step>

</Steps>

## Pitfalls

| Do | Avoid |
|---|---|
| Write the JSON report outside the folder you check | `alta lint . --json > report.json`: the shell creates the empty `report.json` first, and the check fails on it |
| `--strict` in CI, so a warning blocks the merge | Letting warnings pile up until they matter |
| One `alta lint .` at the root | A list of files to keep up to date by hand |
| The same Node version as on your machine (22.18 or later) | A version your machine does not have |

Known limits, said plainly: files without a `"schema"` are skipped and listed under `skipped`: that is how a `package.json` stays out of the check.

## Go further

- [alta lint](https://docs.altasystem.ai/reference/cli/lint): every option and the exit codes.
- [Errors](https://docs.altasystem.ai/reference/errors): each rule the report can name.
- [Standards and versions](/concepts/standards-and-versions): what changes when a standard moves.

<NextSteps :items="[
  { title: 'Connect the author MCP', text: 'Let your agent write and check content too.', link: '/guides/tools/connect-mcp', kind: 'guide' },
  { title: 'Publish a chart', text: 'Share a chart from the same repository.', link: 'https://docs.altasystem.ai/marketplace/publish', kind: 'guide' },
  { title: 'alta lint', text: 'Every option of the command.', link: 'https://docs.altasystem.ai/reference/cli/lint', kind: 'reference' },
]" />
