# RFC 0060: What the machine has already, said in the question

| | |
|---|---|
| State | accepted |
| Format | two fields of `alta.chart/0.1` (`values.<id>.ideas`, `parts[].downloads`), a file per language in `previews[].file`, two fields of an ask of `alta.onboarding/0.3` (`machineIdeas`, `downloads`) |
| Issue | none |
| Authors | the maintainers |

## Problem

A question asked for the name of a folder of a tablet without showing the folders it has. A choice that brings a
download did not say its size, nor that the file was already there. A preview with words in it showed them in one
language.

## Proposal

1. **`values.<id>.ideas: { "folders": "remarkable" | "ipad" | "$<choice>" }`**, on a text value: the folders read on this
   machine are proposed under the field (`GET /api/charts/ideas?id=&value=`, 12 at most). The list of what may be read is
   closed; reading writes nothing. With none, the field is alone.
2. **`parts[].downloads`**, files under `~/` that are there once the part's download is whole. All of them there, an add
   says that nothing is left to download.
3. In a guide, **`machineIdeas: true`** on an ask whose value has ideas, and **`downloads: { choice, mb, here? }[]`** on an
   ask with choices.
4. **`previews[].file`** is a path, or `{ en, fr }`, two files of one kind.

## What does not change

A folder that is not proposed can be typed. The proof of a part.
