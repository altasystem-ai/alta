---
"@altasystem/ui-core": minor
"@altasystem/cli": minor
---

The documents of a space are read page by page, past 20: `GET /api/spaces/<space>/documents` and the tool `knowledge_search` take `from` and answer `total` and `next` (alta-knowledge-0.1 §4). `SpacesSource.documentPage` gives one page with the filters' choices; `alta knowledge search --from <n>` shows the next 20.
