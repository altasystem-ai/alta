# RFC 0067: A model a line of the install brings

| | |
|---|---|
| State | accepted |
| Format | two fields of an install line of `alta.onboarding/0.3` (`models`, `there`) |
| Issue | none |
| Authors | the maintainers |

## Problem

The model an agent runs on the machine is chosen by its memory: 9 GB on one, 2.5 GB on another. The line of the install
could name only one, so its size and its time were wrong elsewhere. And when that model is also the one a later line
uses, the later line still announced it as a download to come, in the background, while the install was waiting for it.

## Proposal

On an install line of a guide:

1. **`models: { has, size, memory? }[]`**: the local AI model the line downloads, by the machine's memory in GB. The first
   one whose `memory` the machine has; the last one has none. In place of `size` and `saves`.
2. **`there: { title, why? }`**: the words of a line when all it `saves` is on the machine already, or comes with a line
   before it. What a line before brings is not counted a second time.

## What does not change

What is installed and its order. The names a line may use (`HOLDS`). `background`.
