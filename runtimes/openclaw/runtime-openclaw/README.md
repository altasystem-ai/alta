# runtime-openclaw (kind runtime)

The chart that installs OpenClaw, the runtime your agents run on today, and keeps it alive
([alta-runtime-0.1](../../../docs/standards/alta-runtime-0.1.md) §8). Its adapter is `runtimes/openclaw/` (manifest
`runtime.json`, code `adapter.mjs`); this folder only holds the chart.

| | |
|---|---|
| Part `runtime` | `runtime.install { runtime: "openclaw" }`: the OpenClaw command (and the app on macOS), its model provider and its Gateway service. Undo: a command, shown on the plan card |
| Proofs `installed`, `ready` | `{ type: runtime, id: openclaw }`: OpenClaw is there, in the adapter's range, and its Gateway answers |
| Proof `alive` | `runtime-alive`, every 5 minutes: `{ type: runtime, id: openclaw, state: alive }`, with the repair `recover-runtime` (`runtime.recover`, suggested, always asked unless the owner allows it) |
| Network | at install only: openclaw.ai, GitHub (the app's releases) and the npm registry. Once installed it is `local` |
| Systems | macOS and Linux (no app on Linux: the command and its `systemd --user` service) |

**A machine that already runs OpenClaw is not reinstalled.** When the runtime is there and healthy (the adapter's
`detect` says present, in range, healthy), the `installed` proof passes, so the part's plan has nothing to do: the
chart is recorded as installed with no step run. That is how an existing machine moves to runtimes.

The chart `alta-os` requires this one (`requires.charts`), so the base of a world installs its runtime first.

```sh
node tools/cli/bin/alta.mjs lint runtimes/openclaw/runtime-openclaw
```

---

# runtime-openclaw (type runtime)

La carte qui installe OpenClaw, le runtime sur lequel tournent tes agents aujourd'hui, et le garde en vie. Si OpenClaw
tourne déjà et va bien sur ta machine, sa preuve `installed` passe : rien n'est réinstallé, la carte est simplement
notée comme installée. Réseau seulement à l'installation (openclaw.ai, GitHub, npm) ; ensuite tout reste local.
