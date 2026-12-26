# RFC 0082: The voice of the owner

| | |
|---|---|
| State | accepted |
| Format | `alta.system/1` (the block `ownerVoice`); two executors, `owner-voice.learn` and `owner-voice.forget` |
| Issue | none |
| Authors | the maintainers |

## Problem

A memory made from recordings must know which words are the owner's. A transcript only gives labels: a made-up one
("Speaker 2"), or a name somebody typed. A label may cover two persons, so a name typed by hand attributes to the owner
what another person said. The sound itself says who speaks, and nothing on the machine listens to it.

A page where the owner records their voice needs two things the engine does not have: an action that learns a voice
from the card's recorder, and a place in the machine's document that says how far the voice is known.

## Proposal

- A module, `owner-voice`, computes a voiceprint on the machine and compares each passage of a recording with it. It
  says `owner`, `other` or `unsure`. Nothing leaves the machine, and the voice of nobody else is kept.
- `owner-voice.learn` records one take in its card (`capture: "audio"`, as `voice.hear` does) and adds it to the
  voiceprint. A take with too little speech, too much noise or several voices is refused, with the reason as one word.
- `owner-voice.forget` erases the voiceprint. It is erased and not archived: a copy kept would not be forgetting.
- `ownerVoice` in the machine's document: `state` (`absent`, `none`, `learning`, `ready`), `takes`, `seconds`,
  `recordings` and `at`. Counts only, never the voiceprint.

## Alternatives

- **An argument of `voice.make`.** That one makes the voice an agent speaks with; a voice to recognise is another
  thing, kept elsewhere, and erased by another gesture.
- **A route of its own for the state.** A page reads the machine's document and nothing else.
- **Trusting the name typed in the transcript.** Measured on real recordings, a part of what carries the owner's name
  is somebody else.

## Compatibility

A new optional block and two new executors: every document valid before is valid after. A reader older than this change
refuses the block as an unknown key.
