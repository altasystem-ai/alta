# RFC 0065: A choice another answer rules out

| | |
|---|---|
| State | accepted |
| Format | one field of an ask of `alta.onboarding/0.3` (`off`) |
| Issue | none |
| Authors | the maintainers |

## Problem

An answer can make a later choice impossible: an agent that needs a long working memory cannot think with a small model
of this machine. The choice was offered all the same, and failed during the install.

## Proposal

In a guide, on an ask with choices: **`off: { choice, when: { step, is }, why }[]`**. While the earlier answer is one of
`is`, the choice is shown greyed, with `why`, and cannot be picked nor proposed. An answer given before it was ruled out no
longer counts: the question proposes another one.

## What does not change

A choice announced for later still says "Soon"; the other reasons a choice carries by itself (`off`, `resources`) come after
this one, which says more. What the server accepts and proves.
