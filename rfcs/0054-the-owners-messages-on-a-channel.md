# RFC 0054: The owner's own messages on a channel, read by their main agent

| | |
|---|---|
| State | accepted |
| Format | the table of executors (`channel.read`, `channel.topics` on WhatsApp), the plan card (`items[].id`), `alta.runtime/0.1` (`bind { kind: "channel" }`: `args.read`, `args.agents`) |
| Amends | [RFC 0052](0052-several-actions-at-once.md) §3 (a group per agent) and §4 (reading as an access of its own) |
| Issue | none |
| Authors | the maintainers |

## Problem

1. RFC 0052 says that reading the owner's other conversations is an access of its own. No action gave it.
2. WhatsApp has no topics inside a group, so `channel.topics` had nothing for it, though a WhatsApp community holds one
   group per agent under one name.
3. The owner chooses among what a card lists (which agents get a group, which discussions are left aside), and an item of a
   card had only a name to be chosen by.

## Proposal

1. **`channel.read { channel, state, except? }`**: `on` keeps the owner's own messages on their machine, as they arrive, for
   the main agent alone, which gets a tool that only reads. `off` deletes every copy. `except` leaves discussions aside. Who
   may write to the agents, and to whom the agents may write, do not change: no contact gets an answer.
2. **One link.** The runtime reads on the connection the channel already has. No second linked device, no second QR code.
3. **`channel.topics` on WhatsApp** makes a community on the linked number: a general group for the main agent, one group per
   agent of `agents`. The owner is alone in them, and the only one answered there.
4. **`items[].id`**: what an action accepts to name an item of its card. It is never a phone number nor an address: a
   discussion is named by a mark made from its address.

## What does not change

A runtime that cannot do one of these answers `unsupported`, and the page does not offer it. Every other group stays closed.

## Limits, said on the card

WhatsApp has no read-only link: it is Alta that holds back what an agent would send. The messages an agent reads go to the
model it uses. The past is what the phone sends when it is linked, so access given later starts with the new messages.

## Compatibility

Additions only.
