---
title: "core/system/owner-voice.ts"
type: "reference"
outline: [2,3]
---

# `core/system/owner-voice.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/system/owner-voice.ts"><code>core/system/owner-voice.ts</code></a> · <code>npm run docs:gen</code></p>

What a machine knows of its owner's voice (RFC 0082, alta-system-1 §3f): the counts the module owner-voice keeps beside the voiceprint, as the machine's document shows them. Pure. Never the voiceprint itself.

**Standards that cite this file**: [alta.system/1: the state of a machine](/reference/advanced/specs/alta-system-1)

## Exports

### `OWNER_VOICE_STATES` <Badge type="info" text="const" />

```ts
const OWNER_VOICE_STATES = ["absent", "none", "learning", "ready"] as const
```

### `SystemOwnerVoice` <Badge type="info" text="interface" />

```ts
interface SystemOwnerVoice {
  state: (typeof OWNER_VOICE_STATES)[number];
  /** Takes of the microphone, seconds of speech, recordings of a connected account: what the voiceprint is made from. */
  takes: number;
  seconds: number;
  recordings: number;
  /** When something was last learnt. */
  at?: string;
}
```

### `ownerVoiceRow` <Badge type="info" text="function" />

The document's block, from whether the module is there and what it keeps (`undefined`: nothing learnt yet, or unreadable).

```ts
function ownerVoiceRow({ installed, kept }: { installed: boolean; kept?: unknown }): SystemOwnerVoice
```

### `ownerVoiceProblems` <Badge type="info" text="function" />

```ts
function ownerVoiceProblems(x: unknown): { rule: "system.owner-voice" | "system.key"; field: string; msg: string }[]
```
