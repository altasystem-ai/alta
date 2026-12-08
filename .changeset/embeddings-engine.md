---
"@altasystem/sdk": patch
---

alta-os 0.8.0 needs `embeddings` (`default: "ollama"`): the part `memory` is applied with `need:embeddings` and names
it in its proof's inputs; the alive proof and repair of the embeddings model come from the provider's row
(`need-ollama`, `need-ollama-pull`). The executor `setup.alta-apply` takes `embeddings` as `ollama`, `openai` or
`voyage`, and no longer takes `embeddings_key` or `embeddings_provider` (a cloud key is the provider's sign-in). The
check `part { id, inputs }` takes `embeddings` among its inputs. `chart.capabilities` accepts the capability of a
repair a need's provider carries. The engine's answers key `embeddings` is the owner's default of the kind.
