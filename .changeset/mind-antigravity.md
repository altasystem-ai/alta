---
"@altasystem/sdk": minor
"@altasystem/ui": patch
---

A new mind, `antigravity`: Gemini through Google Antigravity, with the owner's Google account. Google's own Antigravity CLI (`agy`) signs in and keeps that sign-in (sign-in tool `antigravity`, flow `link-code`: `agy login --no-browser`, the Google link shown in the page and the code pasted there; package `agy` of `pkg.install`, Google's installer). `runtime.bind { kind: "mind", provider: "antigravity" }` adds OpenClaw's plugin `@openclaw/acpx`, which runs `agy acp`, and with `primary` makes `acp-antigravity/gemini-4-neon` the default model; `model { mind: "antigravity" }` reads the CLI's sign-in and the plugin. The runtime keeps no Antigravity token.
