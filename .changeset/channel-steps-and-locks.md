---
"@altasystem/ui-core": minor
"@altasystem/ui": minor
"@altasystem/sdk": minor
"@altasystem/cli": minor
---

- `<alta-plan-card>` shows what a person does in the service first (`todo` of the plan card, RFC 0052), one step at a time, and sees each one done by itself.
- An action whose turn has not come names the one it waits for and starts by itself; "Try again" starts the action again.
- `channel.topics` makes a Telegram group with one topic per agent.
- A channel has no direction any more: `connects.directions` is for a source only (`read`, `send`). `spaces[].channels`, `SpacesSource.channel` and `alta space channel` are removed.
