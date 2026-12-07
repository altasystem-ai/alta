---
"@altasystem/sdk": patch
---

`runtime.bind { kind: "mind", provider: "claude" }` no longer opens a Terminal window on a Mac: the runtime's own
login asks nothing, so the server runs it itself under a pseudo-terminal (Gateway stopped, then started again), with
progress. The Terminal window stays as the fallback, and for `codex`.
