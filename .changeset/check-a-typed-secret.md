---
"@altasystem/sdk": minor
"@altasystem/ui-core": minor
"@altasystem/ui": minor
---

`client.checkSecrets(target, secretsFrom)` asks the service whether a typed token is good before the agreement: nothing changes, and the secret field stays filled for `agree`.
An accepted Slack bot token also lists the persons of its workspace (`people`), for the page to ask who talks with the agents.

`channel.connect` takes `owner` for Slack (the person who talks with the agents, no pairing code), and `channel.rooms` makes a private channel per agent in Slack too.
