# @altasystem/cli

`alta`: package an agent once; it runs anywhere, and keeps running. The command for authors of Agent Charts and Alta
content: create a chart from a skeleton, lint it, see what installing it does, package it into a deterministic
archive, then install, upgrade, uninstall and check the releases of a machine through that machine's own server.

One file (`dist/alta.js`), the SDK and the standards bundled in, no runtime dependency.

## Install

```sh
npm install --save-dev @altasystem/cli
```

Node 20 or later. Or run it once with `npx @altasystem/cli <verb>`.

## Example

<!-- This block is run as it is by the repository's tests, in an empty folder. -->
```sh
npx alta version
npx alta chart new my-chart
npx alta lint my-chart
npx alta template my-chart
npx alta package my-chart
```

`chart new` writes a chart that passes `lint` (one warning: the source block still holds placeholders until you
publish). `template` prints what installing it would do, read only. `package` writes `my-chart.alta.tar` and prints
its digests. `alta install` asks the machine's server for a plan and runs nothing without `--yes`.

A few verbs belong to the Alta OS repository and say so outside it: `alta lint --repo`, `alta world dev`, `alta mcp
--author`, and `alta schemas` without `--out`.

## Links

- Reference of every verb: https://docs.altasystem.ai/reference/cli/
- Every rule, with its fix: https://docs.altasystem.ai/reference/errors
- Source and issues: https://github.com/altasystem-ai/alta

## Status

Version 0.x, the same version as `@altasystem/sdk`. Verbs and options may change between minor versions. Published
from the repository's CI, with a provenance statement.

Licence: Apache-2.0 (see `LICENSE`).
