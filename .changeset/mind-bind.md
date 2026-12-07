---
"@altasystem/sdk": minor
---

A mind need bound to Claude or ChatGPT now also binds it into the runtime: the new executor `runtime.bind { kind:
"mind", provider }` (the runtime's verb `bind`) is generated after the provider's sign-in, proven by `model { mind }`.
Breaking, before 1.0: the executors `setup.claude-signin` and `setup.openai-signin` are removed; a quest step names
`runtime.bind { kind: "mind", provider: "claude" | "codex" }` instead.
