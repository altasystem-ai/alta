<!--
Thanks for the pull request. Keep it to one concern. Small fixes can come straight here; a feature or anything a
person will see starts with an issue, and a change to a format starts with an RFC. Written with an AI assistant?
Welcome, same bar: you read every line and the evidence below shows the checks you ran yourself.
See CONTRIBUTING.md, sections "The pull request" and "Review".
-->

## What problem this solves

<!-- A sentence or two, and the issue it closes: "Closes #123". -->

## What changed

<!-- The change in a few lines: files or areas, and why this way. -->

## Evidence

<!--
The commands you ran and what they printed (the end of the output is enough). A screenshot for anything a person
sees. For anything the docs tell a person to do, say that you ran it as they would.
Then the level it was tried at (CONTRIBUTING.md, step 4) and what was not tried. "Works" and "verified" are words for
the last level only.
-->

```
npm run build
npm run typecheck              # tsc: the page, core/, the packages, and the server (tsconfig.server.json)
npm run lint                   # ESLint: server/ and runtimes/
npx vitest run
npm run check:content
npm run docs:build
zsh engine/tests/run.sh
npx playwright test --trace off
```

- Tried at: coded | tried on the fakes | opened on a real machine | played to the end on a real machine
- Not tried:

## Format page

<!--
Which page of docs/standards/ did you read? Did this change one? A format change updates its page, the validator in
core/, the rule in packages/sdk/src/rules.ts (with a fix and an errors anchor), the JSON schema
(npm run alta -- schemas), the generated reference (npm run docs:gen) and an example under examples/.
-->

- Read:
- Changed: no

## CLA

<!--
Every author of a commit here signed the Contributor Licence Agreement once (CLA.md): see CONTRIBUTING.md#sign-the-cla.
First pull request? Add your entry to .github/cla/signatures.json. A check refuses the pull request otherwise.
-->

- [ ] Every commit is signed off (`git commit -s`).

## Checklist

- [ ] One concern in this pull request.
- [ ] Tests added or updated; they use a temporary home and the fakes in `tests/fakes`, never the real machine, and
      no fake was weakened.
- [ ] Texts an owner or an author reads exist in English and in French; interface words address nobody (no "tu" or
      "vous"), except the game's own texts.
- [ ] No secret, token or personal data in code, tests, fixtures, logs or screenshots.
- [ ] Generated files were regenerated (`npm run docs:gen`), not edited by hand; `CHANGELOG.md` is not edited.
- [ ] A published package (`packages/*`, `tools/cli`) changed: a changeset is added (`npm run changeset`), or the
      change is invisible to its users.
