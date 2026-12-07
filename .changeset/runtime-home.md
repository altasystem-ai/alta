---
"@altasystem/sdk": minor
"@altasystem/cli": minor
---

A runtime manifest says where the runtime keeps its state: `home` (required, such as `~/.openclaw`) and, for a runtime
that can keep a named second install on the same account, `profile` (`{ "home": "~/.openclaw-{profile}", "env":
"OPENCLAW_PROFILE" }`). New rule `runtime.home`; the JSON schema has both fields. Breaking before 1.0: a manifest
without `home` no longer passes. `alta runtime new` writes `home`, and its skeleton's `locate` answers
`{ runtime: { home, profile? } }`.
