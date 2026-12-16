---
"@altasystem/sdk": minor
"@altasystem/ui-core": minor
"@altasystem/ui": minor
---

Sign-ins of a machine (RFC 0038): the check `browser { site }` and the executor `browser.signin { site, space? }` sign the owner in to a site in the agent's own browser and read until when its session is kept; `alta.system/1` connections list their `signins` (state `ok`, `expiring`, `expired`, `missing` or `unknown`, dates, the step that renews them); a space's site keeps `expires`. `<alta-connection-list>` shows each sign-in with a Renew button, and `SystemSource.checkSignins()` asks the server to read them again.
