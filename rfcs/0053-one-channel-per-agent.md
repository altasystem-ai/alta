# RFC 0053: One channel per agent on the owner's own server

| | |
|---|---|
| State | accepted |
| Format | the table of executors (`channel.rooms`), the plan card (`waits`, `choices`, `on`, `pairs`), `alta.runtime/0.1` (`bind` with `args.rooms`) |
| Issue | none |
| Authors | the maintainers |

## Problem

Connecting Discord took five steps made by hand, a setting to find in the developer portal, an invitation address to
build and a pairing code to copy back. Every agent then answered in the same direct message, with nothing to tell them
apart. The token alone gives a program what it needs to do most of it.

## Proposal

1. **`channel.rooms { channel, server?, lang? }`**: on the owner's own server, by the bot already connected, one private
   channel per agent, each routed to its agent. Played again, it makes only what is missing. An agent created later gets
   its channel by itself.
2. **Four fields of the plan card**, for what only a person may do or say first. With `blocked`:
   - `waits { url, label }`: done elsewhere, on this page of the service. The page plans again to see it done.
   - `choices { arg, options }`: an argument to pick, and the values found.
   - `pairs: true`: nobody is paired on the channel yet, `channel.pair-approve` comes first.

   And `on { name, url? }`: the place the action acts on.
3. **`bind { kind: "channel", args: { rooms: true, who, server?, lang?, kept? } }`** for an adapter. `who` is the person
   paired: the server adds it, a step that gives it is refused.
4. **`channel.connect` of Discord** turns on the Message Content intent and lets the owner of the application in. No
   code is asked. An application a team owns names no person: the pairing code stays.
5. **Slack too.** `channel.connect` takes `owner`, the one person who talks with the agents: Slack's tokens do not say who
   made the app, so the check of the bot token (`POST /api/runs/secrets/check`) lists the persons of the workspace
   (`people`) and the page asks for one. `channel.rooms` then makes one private channel per agent in that workspace;
   `server` is Discord's alone. A provider whose person is chosen this way has no pairing sign-in.

## Compatibility

Additive: no file valid before is refused. A runtime whose adapter cannot make channels answers a validation problem.

## Security and privacy

The channels are private to the person known on the service and the bot, and nobody else gets an answer. A person written in
`owner` is an id of the workspace, checked with the service before anything is stored, and never sent back to the page. The token stays on the
machine: the runtime's secret store, and the login keychain for the later steps. An undo puts the routes back and leaves
the channels in the service, with their messages.

## Alternatives

- **`todo` (RFC 0052) alone.** It lists steps to follow in order. Here a single step is left, with an address built for
  this bot, or a value to pick among those found.
- **A run that waits for the bot to join.** It would hold the runtime while a person is in another window.
