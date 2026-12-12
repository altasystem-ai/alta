---
title: Ways to contribute
type: index
description: "Find the right way to help Alta OS: a fix, a feature, a change to a standard, the docs, a chart, or a security report."
---

# Ways to contribute

Alta OS is open source, and every kind of help counts: a fixed typo, a clearer error message, a test that shows a bug, a new field in a standard. This page tells you where each kind of change goes, so your first message lands in the right place.

## Pick your path

| You want to | Start with | Read |
|---|---|---|
| Fix a typo, a broken link, a failing test, a bug you can show with a test | A pull request, directly | [Open a first pull request](/contribute/pull-request) |
| Add a feature, an executor, a check type, anything a person will see | An issue that says what problem it solves | [Open an issue](https://github.com/altasystem-ai/alta/issues/new?template=feature.yml) |
| Add a field, a kind or a lint rule to a standard | An issue, then an RFC | [Propose a change to a standard](/contribute/standards) |
| Improve a page of these docs | A pull request on the page (every page has an "Edit this page" link) | [Improve the docs](/contribute/docs) |
| Share a chart you made (an agent, a module, a skill) | The charts repository, not this one | [Publish a chart](/marketplace/publish) |
| Report a vulnerability | A private report, never a public issue | [Report a vulnerability](/contribute/security) |

Not sure? Open an issue and ask. A question is never a wrong issue.

## What every change shares

- **The standard comes first.** What the engine, the CLI or the server does with a chart, an index or a runtime adapter is written in a standard, and checked by the same code everywhere. If a standard can say what you need, use its fields. If it cannot, change the standard first.
- **Actions come from a closed list.** An action that changes a person's machine is an executor from a closed list: it shows a plan, runs after the person agrees, and never takes a shell string.
- **Tests use fakes.** No test writes to a real home folder, runs a real installer or signs in for real.
- **Two languages.** Every text an owner or an author reads exists in English and in French. The French of these docs says "tu"; the words of an interface address nobody (no "tu", no "vous").
- **One concern per pull request**, and at most five open at a time.

The full rules are in [CONTRIBUTING.md](https://github.com/altasystem-ai/alta/blob/main/CONTRIBUTING.md). Everyone who takes part follows the [Code of Conduct](https://github.com/altasystem-ai/alta/blob/main/CODE_OF_CONDUCT.md).

## Getting help

Start with these docs and the [errors page](/reference/errors): every `alta lint` message links to its rule and its fix. For anything else, [SUPPORT.md](https://github.com/altasystem-ai/alta/blob/main/SUPPORT.md) says where to ask. Maintainers answer on a best-effort basis, in English or French.

<NextSteps :items="[
  { title: 'Open a first pull request', text: 'Set up, run the checks, sign off, open it.', link: '/contribute/pull-request', kind: 'guide' },
  { title: 'Propose a change to a standard', text: 'From an issue to an accepted RFC.', link: '/contribute/standards', kind: 'guide' },
  { title: 'How decisions are made', text: 'Roles, lazy consensus, becoming a maintainer.', link: '/contribute/governance', kind: 'concept' },
]" />
