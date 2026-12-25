---
title: "alta.install/0.1: the single Alta OS install script"
type: "reference"
---

# alta.install/0.1: the single Alta OS install script

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-install-0.1.md"><code>docs/standards/alta-install-0.1.md</code></a> · <code>npm run docs:gen</code></p>

Code: [`core/install/alta-os.ts`](/reference/advanced/core-api/install-alta-os) (interface and output validator only). Tests: [`tests/install-alta-os.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/install-alta-os.test.ts).

Status: **alpha**. This format can still change before its 1.0; a change follows the versioning rules of the project and is announced in the changelog.

The contract of one script for the Mac (native, no Docker) and the cloud image: nothing chains by itself; each part is
a separate, idempotent command, and an app's steps run them in order with the owner's agreement. No script of this
repository speaks it yet: Alta OS installs its parts with the engine's own command,
`engine/scripts/install/alta-step <part> plan|apply|check --json` (`engine/STEPS.md`), which the
executors `setup.alta-plan`, `setup.alta-apply` and `setup.alta-check` run ([runs-routes-checks](runs-routes-checks)). The parts are the same.

```
install.sh <part> plan|apply|check --target macos|docker --json
parts: machine, mind, tools, memory, agents, map, modules, upkeep
env:   ALTA_HOME (default ~/.alta), ALTA_NONINTERACTIVE=1 (never prompts)
exit:  0 ok, 1 failed, 2 bad arguments, 3 unsupported target, 4 would prompt
```

Outputs (JSON on stdout, schema `alta.install/0.1`):
- `plan`: `{ part, target, steps: [{ id, does, writes[] (under ~/ or $ALTA_HOME/ only), needs?, done? }] }`;
- `check`: `{ part, target, ok, present[], missing[] }`, `ok` exactly when nothing is missing;
- `apply`: `{ part, target, ok, did[], skipped[], error? }`, a failed apply says why.

Never a secret in argv, env or output (`checkInstallOutput` refuses anything that looks like one). Signing in to
an LLM is the `signin.cli` executor, not this script. `installArgs(part, verb, target)` builds the argv.
