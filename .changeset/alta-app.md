---
"@altasystem/sdk": minor
"@altasystem/cli": minor
---

A new kind of document, `alta.app/0.1`: the manifest of an app for Alta OS (`alta-app.json`: its id, name, summary, version, page, icon, the entries of its left bar, its register, its docs). The SDK validates it (`checkApp`, rules `app.schema`, `app.unknown-key`, `app.id`, `app.text`, `app.version`, `app.view`, `app.icon`, `app.nav`, `app.register`, `app.docs`, `app.duplicate`) and `alta lint` checks it with its folder; a page that is not built yet is a warning there. RFC 0017, `docs/standards/alta-app-0.1.md`.
