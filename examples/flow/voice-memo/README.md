# voice-memo: a flow that starts on an event

`flow.json` names the event `audio.transcribed` in `on` ([alta-flow-0.1](../../../docs/standards/alta-flow-0.1.md)
§3.1): each time a recording was transcribed, a run starts with the transcript as its input `memo`.

```sh
node server/flows/cli.mjs add examples/flow/voice-memo
node server/flows/cli.mjs approve voice-memo        # a flow that starts by itself is approved first
# what the program that transcribes says, once per recording:
node server/events/cli.mjs emit audio.transcribed audio=memo-0412 file=$PWD/memo-0412.md lang=fr --source voice
node server/flows/cli.mjs status                    # the run the event started
```

The run starts by itself on a machine where Inngest is installed (the module `flows-inngest`): the local engine
does not listen to events. A person starts it on any engine: `start voice-memo memo=<file>`. Its agent steps
need an agent runtime: Alta OS brings one; without it, set `ALTA_FLOW_AGENTS=claude` to run them with Claude Code.
The events are listed in [alta-event-0.1](../../../docs/standards/alta-event-0.1.md).

When the list is approved, the last step says `custom.voice-memo.approved` (its `emits`): another flow, or an
Inngest function of the owner, can start on it.
