# RFC 0049: Skills the agents learn come into the store

| | |
|---|---|
| State | accepted |
| Format | one verb of `alta.runtime/0.1` (`skill.learned`) and one fact of its verb `events` (`skill.changed`), `alta.skill/0.1` (a revision's `runtime`, `agent`, `space`), one event of `alta.event/0.1` (`skill.learned`) |
| Issue | none (from a comparison of the protocol with what the runtimes do on their own) |
| Authors | the maintainers |

## Problem

RFC 0025 gave the machine a store of skills, by revision, and a way to give one to an agent. Only a flow fills it.

The runtimes now let an agent write skills for itself: after hard work it keeps what it learned, corrects it later,
drops what it no longer uses. That is how an agent gets better by itself, and all of it stays inside the runtime. It has
no place in the machine's store, so another agent cannot get it, the owner does not see it, and it is lost with a change
of runtime or a fresh start.

## Proposal

1. **The runtime says a skill changed.** A fact `skill.changed { agent, skill, removed? }` of the verb `events`
   (RFC 0048). The name only, never the text.
2. **The runtime says where it is.** A verb `skill.learned`: `{ agent, skill }` for one, `{}` for all, answering folders
   of this machine. Only what an agent learned, never what a chart or a module put there.
3. **The engine keeps it** as the next revision of the skill of that name, with the runtime, the agent and its space, and
   notes that the agent has it. The same files are not kept twice: an agent that goes back to an earlier text makes that
   revision current again. The event `skill.learned` says it. What was learned before the engine listened is read once.
4. **Giving it** is `skill.give`, unchanged. For the agent that learned the skill, the revision takes the place of its own
   copy, so that it goes on learning from it.
5. **A page shows them.** `GET /api/skills?space=` gives the skills as a space sees them: who learned each version, who has
   which. The desktop app has a tab Skills in a workspace, where one is read, and given after its plan card.

## Rules

None new. A learned skill follows the rules of a skill folder (`skillFolderProblems`), but for its files' types: a script or
an image beside the text is kept.

A skill's name may now be 63 characters and start with a digit, as the runtimes allow.

## Compatibility

An adapter without `skill.learned` changes nothing. `alta.skill/0.1` gains three optional fields on a revision.

## Security and privacy

- A learned skill may hold what an agent read somewhere. It already has it; the store gives it to no other agent without
  the owner, and the plan card names the scripts it comes with.
- An agent of one space may learn from that space's work. Its revisions carry the space, and another space sees neither
  them nor their text.
- The fact and the event name the skill, never its words.

## How it is shown

The tab "Skills" / « Compétences » of a workspace, and the event "An agent learned a skill" / « Un agent a appris une
compétence ».

## Alternatives

- **The agent sends its skill itself**, through a tool of the engine. It would have to think of it each time, and what it
  forgets is lost.
- **Copying the runtime's folder now and then.** It cannot tell what an agent learned from what a module copied there, and
  sees only the last text.
- **One store per space.** Two stores of the same skill, and a flow's skill in neither. A field on the revision is enough.

## Not in this proposal

`skills[].learned` of a chart and the giving of a new revision by itself (RFC 0025 §4, its open questions).
