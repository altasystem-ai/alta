---
title: "The World app's browser tests: content and fixtures"
type: "reference"
---

# The World app's browser tests: content and fixtures

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/world-test-fixtures.md"><code>docs/standards/world-test-fixtures.md</code></a> · <code>npm run docs:gen</code></p>

Code: [`tests/e2e/fixtures.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/e2e/fixtures.ts), `playwright.config.ts`. The servers, the fakes and the sandbox: [test-fakes](https://docs.altasystem.ai/reference/advanced/specs/test-fakes).

Status: **alpha**. This format can still change before its 1.0; a change follows the versioning rules of the project and is announced in the changelog.

The write server's game is [`content/branches.json`](https://github.com/altasystem-ai/alta/blob/main/content/branches.json) with the quests of [`tests/fixtures/do-it/lab.quests.json`](https://github.com/altasystem-ai/alta/blob/main/tests/fixtures/do-it/lab.quests.json) and of
[`examples/signin/practice.fragment.json`](https://github.com/altasystem-ai/alta/blob/main/examples/signin/practice.fragment.json) added (`WORLD_BRANCHES`).

[`tests/e2e/fixtures.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/e2e/fixtures.ts): `SERVERS`, `headers(s)`, `openGame(page, s, query)` (returns page and console errors),
`W(page, expr)` (evaluates with `w = window.__world`), `api(request, s, method, path, data?)`,
`resetSave(request, s)`, `readCalls()` (the write server's journal). The quest panel (`<alta-quest-rail>`, `#rail`):
`rail(page)`, `railNow(page)` (its step to do now), `railStep(page, id)`, `openInRail(page, uid)` (the journal, the
quest's card, then "Do it in the quest panel"), `tickInRail(page)` (the primary control of the step to do now),
`stepState(page, id)`, and `playGuide(page)` (the first-session guide played to its end).
