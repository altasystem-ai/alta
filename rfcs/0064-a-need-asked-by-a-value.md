# RFC 0064: A need asked by a value

| | |
|---|---|
| State | accepted |
| Format | one key of a need of `alta.chart/0.1` (`from`) |
| Issue | none |
| Authors | the maintainers |

## Problem

A need asks its question in the words of the engine ("How it sends its messages"), at a place the engine picks, and is
answered with no question when the owner has a default. Some charts ask for a provider as a choice of their own: a
brief is read aloud or not, and on which channel; only then, with which voice. Written with needs, the owner read
questions that had no meaning in that chart. Written with values, the chart copied by hand the sign-ins, the services
and the pairing of each provider, and lint said so (`chart.need-instead`). The copy went stale: it still asked for a
pairing code on a channel whose connection no longer needs one.

## Proposal

1. **`from`** on a need: `"channel": { "from": "$audio-channel" }`. The choice value keeps its question, its words, its
   order, its group and its `when`. Each of its choices is `none`, or a provider of the kind by its id or by the engine's word for it.
2. What each provider brings comes from its row of the table: its sign-ins, its online service, the chart that puts it
   on the machine. Each is held by the answer that names it (`when`), exactly as a chart could write it by hand.
   What a chart writes itself under the same id stays.
3. The answer is a value: read and changed like any other (`$audio-channel`, `when: { "value": … }`). Nothing is
   bound, so the owner's default provider is neither read nor changed, and the need has no step of its own.
4. `why` ends the sentence of the connection; `features` checks the choices. The keys that say how to pick a provider
   (`accept`, `prefer`, `default`, `reuse`, `optional`) are refused: the choices are the list.
5. A channel, a voice, a transcription and embeddings only. A mind is bound into the runtime, a browser signs in to
   sites, a database gives each chart its own: those stay needs the engine binds.
6. ElevenLabs is a provider of `speech` (`elevenlabs-speech`).

7. A sign-in and a service are compared by what they reach, not by their id: a chart that stops writing them by hand
   asks its owner for nothing more.

## What does not change

A need without `from`. A choice value that picks a provider with no need naming it is still a warning.

## Left out

The provider table is still closed to charts.
