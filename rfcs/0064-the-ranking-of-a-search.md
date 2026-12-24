# RFC 0064: Who ranks what the memory finds

| | |
|---|---|
| State | accepted |
| Format | the need kind `rerank`, the check `rerank` and the input `rerank` of `setup.alta-apply` in `alta.chart/0.1`; the kind `rerank` of `defaults` in `alta.system/1`; `asks[].switch` in `alta.onboarding/0.3` |
| Issue | none |
| Authors | the maintainers |

## Problem

A memory indexed online used one service for everything. A service that ranks the results of a search (a reranker) can
sit beside another one that indexes the pages, but a chart had no word for it, and the owner no place to choose it. The
memory's program decided by itself, from the keys it found: with two keys set, it could index with the wrong service, or
send every search to a service nobody had chosen.

## Proposal

1. **A need kind `rerank`**, with two providers: `memory-order` (the memory's own order, nothing is sent) and
   `voyage-rerank` (Voyage AI reads the search and the excerpts found).
2. **A provider's row says what it works `beside`**: another kind, and the providers of it. The need is bound after that
   kind, among the providers that go with it, and follows it when it changes. So a memory on the machine never sends its
   searches out, one indexed by Voyage AI is ranked by it with the same key and no question, and one indexed by OpenAI
   leaves the choice, off by default.
3. **The part `memory` takes `rerank: none | voyage`** and always writes the setting, on or off. Changing it indexes
   nothing again.
4. **A check `rerank { provider }`**: the setting is the one chosen and, for a service, a key is set. Neither the key nor
   a page is read.
5. **`asks[].switch: { on, off }`** in a guide: a question of two choices drawn as one switch under the answer that
   brings it.

## What does not change

How the memory is indexed, and its keys: one key per service, kept where it was. A service of ranking that does not
answer never stops a search: the memory gives its results in its own order.
