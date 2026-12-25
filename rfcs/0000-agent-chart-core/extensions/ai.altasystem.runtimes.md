# `ai.altasystem.runtimes`

What one agent program can do and the others cannot. The chart stays installable everywhere: this is only used where it
applies.

```json
"extensions": {
  "ai.altasystem.runtimes": {
    "openclaw": { "versions": ">=2026.11.0" }
  }
}
```

| Field | What it says |
|---|---|
| `<runtime>.versions` | the versions it was tried on; another one is a warning before installing, not a refusal |
| `<runtime>.automations.<id>.trigger` | a file, in `ai.altasystem.runtimes/`, that starts the automation on that program; Alta's own charts only |

There is no way here to write an agent program's own settings: a chart that needs them does not run everywhere, and
belongs to that program.
