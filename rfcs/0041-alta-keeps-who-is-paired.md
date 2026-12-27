# RFC 0041: Alta keeps who is paired, and tells the runtime where automatic messages go

| | |
|---|---|
| State | accepted |
| Format | `alta-runtime/0.1` (`bind { kind: "channel", args: { code } }` answers `who`; `bind { kind: "channel", primary: true, args: { to } }`); `alta.chart/0.1` (a system chart's channel need generates `bind-need-<id>`; the check `channel` takes `state: "default"`); executor `runtime.bind` takes `kind: "channel"` |
| Issue | none (asked by the owner on 2026-12-21) |
| Authors | the maintainers |

## Problem

RFC 0040 made the channels add up and let the owner pick a default channel: the one where messages no conversation
asked for go (a reminder, an automation, an answer that comes later, an alert). Alta wrote that choice in its own
files only. The runtime never heard it:

- OpenClaw sends an automation's result to a destination of its own (`cron.delivery`, or the conversation that created
  the job), never to a pairing approval: "DM pairing-store approvals are not fallback recipients; set `delivery.to`".
  So an automation set up in Alta reached nobody, or the chat it happened to be created in.
- The address of the person paired on a channel (the Telegram user id the bot saw) lived only in the runtime's pairing
  store. Alta could not tell the runtime "write to the owner on Telegram", and a runtime changed later would start with
  nobody to write to.

The owner put it this way: pairing should be Alta's, which calls the runtime, so that Alta holds who is paired
directly, "not the other way round".

## Proposal

1. **The pairing answers who.** `bind { kind: "channel", provider, args: { code } }` in `apply` answers `Result` with
   `who`: the address of the sender whose request carried the code, as the channel names it. OpenClaw: the run reads
   `openclaw pairing list <channel> --json` before approving, and takes the `id` of the request with that code (the
   value OpenClaw then adds to the channel's `allowFrom`). An adapter that cannot tell answers without `who`.
2. **Alta keeps it.** The server's executor `channel.pair-approve` keeps `who` in `~/.local/state/alta/paired.json`
   (`{ <channel>: { who, at } }`, mode 600) and leaves it out of the run's result. It is not a secret, but it is the
   owner's own identity: never in the machine's document, a log, the run journal or an answer to the page.
3. **The system chart tells the runtime.** A chart of kind `system` whose channel need is bound to a channel whose
   owner is known (paired on `telegram`, `slack`, `discord`; the number linked on `whatsapp`) generates one part `bind-need-<id>`:
   `runtime.bind { kind: "channel", provider: "need:<id>", primary: true }`, "Send automatic messages on Telegram",
   after the pairing, proven by the new check state `channel { id, state: "default" }`. The system chart follows the
   machine's default channel (RFC 0040), so changing the default gives it a new revision, and this step runs again
   for the new channel, with its plan card and the owner's agreement like any step.
4. **The server gives the address; the adapter only translates.** For a channel, the server's `runtime.bind` adds `to`,
   the address it kept, to the step's arguments; the step's own `to` is never taken. The verb is
   `bind { kind: "channel", provider, primary: true, args: { to } }`. OpenClaw writes
   `cron.delivery { channel, to }` (its route fields only) (Telegram the user id, Slack and Discord `user:<id>`), undone by
   putting the destination before back. With nobody paired yet, the step is refused with the step to do first. An
   adapter that cannot set a destination refuses the input (Hermes, for now).
5. **The system chart accepts every channel.** `alta-os`'s channel need accepts `inbox`, `telegram`, `whatsapp`, `slack`
   and `discord` (the local inbox still preferred), so it follows any default the owner picks. The engine's own word
   for WhatsApp, Slack and Discord stays `none`: the engine keeps no channel of its own for them.

6. **Paired means someone was paired.** The check `channel { state: "paired" }` passed as soon as no pairing request
   waited, so a channel nobody had written to showed as ready. It now also asks that the server kept who was paired
   on that channel; a channel group of a space keeps the runtime's answer alone. The pairing step and its card then
   stay offered until someone is paired through Alta.

7. **WhatsApp: the number linked.** It has no pairing code: the owner writes to their own number. The adapter reads that
   number from the runtime (OpenClaw: `self.e164` of `openclaw channels status --channel whatsapp --json`) each time, so
   nothing is kept and `to` is not given; automatic messages go to the number's chat with itself. With another number
   linked, the check `state: "default"` fails until the step runs again.
8. **The address never reaches a page.** The plan card shows "the person paired" in place of the address, and the
   probe answers only whether the destination is already that one.

## What does not change

- A reply goes back on the channel its message came from: the runtime's routing, untouched.
- An automation that names its own route keeps it.
- Every other chart's channel need generates nothing new: only the system chart decides where automatic messages go.
- A part that requires the channel need still waits for the last sign-in (the pairing), not for this step.

## Open questions

- **Alerts.** The engine's alert file still names Telegram or ntfy; it could read the same paired address.
- **A hosted machine.** `runtime.bind` needs a terminal and a screen (the mind logins), so a hosted machine cannot run
  the channel step yet; the requirement could move to the mind providers alone.
- **More than one person.** The last pairing on a channel wins. Several people per channel would need a list, and a
  choice of who gets automatic messages.
