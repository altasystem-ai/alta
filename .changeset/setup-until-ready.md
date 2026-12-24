---
"@altasystem/sdk": minor
"@altasystem/cli": minor
"@altasystem/ui-core": minor
"@altasystem/ui": minor
---

An install line may be in the background (`background`, RFC 0051): nothing waits for it. `<alta-setup>` stays on the install until every other line is done, then says how far the background is (`rest`, the event `alta-setup-rest`), so a page opens the app and lets it go on behind. `readyOf()` reads it. An install agreed to is kept in the server's save and goes on by itself when the app is opened again. This replaces `screens.ready`. `saves` names what a machine may have already, left out of the time and of the size.
