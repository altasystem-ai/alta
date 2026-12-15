---
title: Propose a change to a standard
type: guide
description: "Take an idea for a new field, kind or lint rule from an issue to an accepted RFC, with its implementation, examples and docs."
---

# Propose a change to a standard

By the end of this page, you know how to turn "the format cannot say this" into an accepted change: an issue with a real example, an RFC that people can comment on, and the implementation that lands with it.

The standards (`alta.chart`, `alta.runtime`, the index, ...) are a contract with every author and every program that reads their files, so they change more slowly than code, and in the open.

## When you need an RFC

- a new field, kind, value or rule in a standard;
- a new entry in a closed list: an executor, a check type, a route, an action;
- a new schema string, or a change of what a version means;
- anything that makes a file valid today invalid tomorrow.

You do not need one for a bug fix that makes the code match its standard page, for a clearer error message, or for the docs: open a [pull request](/contribute/pull-request).

<Steps>

<Step title="Open an issue" id="issue">

Use the [Standard change form](https://github.com/altasystem-ai/alta/issues/new?template=standard-change.yml). It asks which standard, what cannot be expressed today, and the change you have in mind. The most useful thing you can give is a real example: the chart or the file you wanted to write, and why the existing fields are not enough.

</Step>

<Step title="Write the RFC" id="write">

Once a maintainer agrees it is worth writing up, copy the template to a new file and open a pull request with it. Keep the number `0000`: a maintainer gives the RFC its number when it is accepted for comment.

```sh [Terminal]
cp rfcs/0000-template.md rfcs/0000-my-change.md
```

The template asks for the problem (with the file you wanted to write), the proposal as it would appear on the standard's page, each new `alta lint` rule with its id, level and fix, compatibility, security and privacy, how the consent step and the docs show it in English and French, and the alternatives you did not choose.

</Step>

<Step title="Discuss it" id="comment">

The comment period lasts at least two weeks from the moment a maintainer labels the RFC ready for comment. Change the text as the discussion goes, and say what changed at the bottom. The state is the first line of the RFC's header: `draft`, `comment`, `accepted`, `implemented`, `declined` or `withdrawn`.

</Step>

<Step title="Land it with its implementation" id="implement">

Before an RFC is merged as accepted, everything a reader of the standard relies on exists:

1. the standard's page, updated;
2. the validator, and the rule in the SDK with its fix and its anchor on the [errors page](/reference/errors);
3. the JSON schema (`npm run alta -- schemas`) and the generated reference (`npm run docs:gen`);
4. examples under `examples/`, including forms that must be refused where it helps;
5. the versioning rule respected: a new optional field is additive and fits a minor version; anything that can break a reader waits for the next major version of that standard.

The implementation can be in the same pull request or in a linked one.

</Step>

</Steps>

## How it is decided

The maintainers of the standard decide by lazy consensus: if nobody objects after the comment period, it goes ahead; an objection must say what would make it go away. For now, the project's owner breaks ties and writes down why (see [How decisions are made](/contribute/governance)). A declined RFC is merged too, with its reason, so the idea is not lost.

Closed lists grow only this way, in reviewed code. A downloaded file never adds an executor, a check type, a route or an action.

The process in full, and the list of every RFC with its state: [rfcs/README.md](https://github.com/altasystem-ai/alta/blob/main/rfcs/README.md). An example of an RFC in comment: [locality and external services](https://github.com/altasystem-ai/alta/blob/main/rfcs/0001-locality-and-external-services.md).

<NextSteps :items="[
  { title: 'Which file for what', text: 'Each standard, its file and the command that creates it.', link: '/reference/standards/', kind: 'reference' },
  { title: 'How decisions are made', text: 'Lazy consensus and who breaks ties.', link: '/contribute/governance', kind: 'concept' },
  { title: 'Open a first pull request', text: 'The checks the implementation must pass.', link: '/contribute/pull-request', kind: 'guide' },
]" />
