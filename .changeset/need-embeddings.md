---
"@altasystem/sdk": patch
---

A fourth need kind, `embeddings` (how the memory indexes its pages for search), with three providers: `ollama` (on the machine), `openai` and `voyage` (cloud, a key signed in with the `secret` flow, sign-in tools `openai` and `voyage`). A need's optional `default` names a candidate bound with no question when the owner has no default of the kind (rule 4b of the binding). New rule `chart.need-default-provider`; `chart.need-kind` takes `embeddings`; the check `embeddings { provider }` takes `openai` and `voyage`. Schemas: a need's `default`, the kind `embeddings`.
