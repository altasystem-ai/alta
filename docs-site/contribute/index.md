---
title: Ways to contribute
type: index
description: "Find the right way to help: a fix, a feature, a change to a standard, the docs, a chart for the store, or a security report."
---

# Ways to contribute

Agent Charts is an open standard, and the repository that holds it takes every kind of help: a fixed typo, a clearer error message, a test that shows a bug, a new field in a standard. This page tells you where each kind of change goes, so your first message lands in the right place.

## Pick your path

| You want to | Start with | Read |
|---|---|---|
| Fix a typo, a broken link, a failing test, a bug you can show with a test | A pull request, directly | [Open a first pull request](/contribute/pull-request) |
| Add a feature, an executor, a check type, anything a person will see | An issue that says what problem it solves | [Open an issue](https://github.com/altasystem-ai/alta/issues/new?template=feature.yml) |
| Add a field, a kind or a lint rule to a standard | An issue, then an RFC | [Propose a change to a standard](/contribute/standards) |
| Improve a page of these docs | A pull request on the page (every page has an "Edit this page" link) | [Improve the docs](/contribute/docs) |
| Share a chart you made (an agent, a team, a module, a skill) | A pull request to the community registry, not to this repository | [Publish a chart](/marketplace/publish) |
| Report a vulnerability | A private report, never a public issue | [Report a vulnerability](/contribute/security) |

Not sure? Open an issue and ask. A question is never a wrong issue.

## What every change shares

- **The standard comes first.** What the engine, the CLI or the server does with a chart, an index or a runtime adapter is written in a standard, and checked by the same code everywhere. If a standard can say what you need, use its fields. If it cannot, change the standard first.
- **Actions come from a closed list.** An action that changes the owner's machine is an executor from a closed list: it shows a plan, runs after the owner agrees, and never takes a shell string.
- **Tests use fakes.** No test writes to a real home folder, runs a real installer or signs in for real.
- **Two languages.** Every text an owner or an author reads exists in English and in French, with the same structure. These docs say "you" in English; their French addresses nobody (no "tu", no "vous", instructions in the infinitive). The words of an interface address nobody in both languages.
- **One concern per pull request**, and at most five open at a time.

The full rules are in [CONTRIBUTING.md](https://github.com/altasystem-ai/alta/blob/main/CONTRIBUTING.md). Everyone who takes part follows the [Code of Conduct](https://github.com/altasystem-ai/alta/blob/main/CODE_OF_CONDUCT.md).

## Which licence your change is under

| Part | Licence |
|---|---|
| The standard, the SDK, the CLI, the UI components, the conformance charts of the runtimes | Apache-2.0 |
| The engine, the server, the apps, the desktop app | Functional Source License (FSL-1.1-ALv2) |

The [contributor licence agreement](https://github.com/altasystem-ai/alta/blob/main/CLA.md), signed once, covers both. The split, folder by folder, is in [LICENSE](https://github.com/altasystem-ai/alta/blob/main/LICENSE).

## Getting help

Start with these docs and the [errors page](/reference/errors): every `alta lint` message links to its rule and its fix. For anything else, [SUPPORT.md](https://github.com/altasystem-ai/alta/blob/main/SUPPORT.md) says where to ask. Maintainers answer on a best-effort basis, in English or French.

<NextSteps :items="[
  { title: 'Open a first pull request', text: 'Set up, run the checks, sign the CLA, open it.', link: '/contribute/pull-request', kind: 'guide' },
  { title: 'Propose a change to a standard', text: 'From an issue to an accepted RFC.', link: '/contribute/standards', kind: 'guide' },
  { title: 'How decisions are made', text: 'Roles, lazy consensus, becoming a maintainer.', link: '/contribute/governance', kind: 'concept' },
]" />
