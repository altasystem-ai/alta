---
"@altasystem/ui-core": minor
"@altasystem/ui": minor
---

`<alta-connection-list>` takes `pages`, the ids of the connections that have a page of their own: their row's button opens it ("Connect" until the connection is in place, "Manage" after; event `{ id, do: "page" }`). A channel chosen whose sign-in was never done reads `missing` with `SigninMissing` in the document, never "was working".
