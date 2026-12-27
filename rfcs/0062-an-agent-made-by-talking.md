# RFC 0062: An agent is made by talking

| | |
|---|---|
| State | accepted |
| Format | `alta.agent-draft/0.1` (new); two verbs of `alta.runtime/0.1` (`skill.find`, `skill.read`) |
| Issue | none |
| Authors | the maintainers |

## Problem

An owner who wants an agent finds it in the catalog, or writes a chart. When none does what they want, only the second
is left, and it asks for a manifest, permissions and proofs. The owner knows something else: what the agent is for.

## Proposal

The owner says it to the main agent of their machine, in a conversation (the mechanism of
[RFC 0056](0056-personalise-a-chart-in-conversation.md)). That agent asks one thing at a time and writes a **draft**, a
small document in plain fields: a name, a role, how it works, what it does on its own, what it must know. Alta checks
it, shows it beside the conversation, and turns it into a chart of the owner's own, which passes the same check as any
chart and is installed the same way.

## Why a draft, not a chart

An agent that writes a chart writes permissions, commands and proofs. The draft has none of these: Alta gives them from a
closed list, and nothing in the draft can start a program. It is also what the owner reads, so it holds only what they
can judge.

## Names that exist

In a first trial with a small model, the agent, asked for its opinion, proposed agents and skills that sounded right. So it
is told those that exist, and the draft is refused when it names another one. When
nothing fits, it says so and goes on.

Telling it all of them did not last: on a machine with 76 agents and 579 skills, the first message was eight times over what
a runtime takes, and the conversation never opened. Alta now compares the owner's words with its catalog itself and tells
the closest, with each message.

## Who saves

In a second trial, the agent forgot to run the command that saved its draft, or said it had. So it runs none: it writes a
file, and Alta checks it after each answer and says what it kept.

## Skills

Four sources, and the owner picks: one that Alta has; one from the registry the runtime reaches; one written in the
conversation; one made from books, videos and articles, by a flow.

A public skill is text written by a stranger. Alta reads it through the runtime (`skill.find`, `skill.read`), sets it aside when
it holds anything but text or when its registry's check is not clean, and copies the words into the owner's chart, at the
version that was read: what its author changes later does not reach the agent.

A skill made from sources takes hours. The agent is made without waiting for it, and the skill is offered to it later.

## What does not change

The format of a chart, its check, its install, its page. An agent made this way is a chart like another: it is changed,
shared and removed like one.

## Left out

Changing an agent that exists by the same conversation. A draft with several agents.
