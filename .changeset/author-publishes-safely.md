---
"@altasystem/sdk": minor
---

`alta lint` and `alta package --public` refuse a file of secrets in a shareable chart (`.env`, `.npmrc`, a private key, a key store: rule `chart.privacy-secret`) and any text file above 256 KB. `alta publish` never prints the user name or the token of the git remote and refuses a link in the folder; `alta attest` never writes inside the folder it signs; `alta repo list`, `search` and `pull` say when `repos.json` cannot be read. A charts repository serves no archive of a withdrawn version, and keeps the ones of the older versions it lists.
