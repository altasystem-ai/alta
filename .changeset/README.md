# Changesets

A changeset is a small Markdown file that says which published package changed, how (patch, minor, major), and one
line for its changelog. Add one in the same pull request as the change:

```
npm run changeset
```

It asks which packages changed and writes `.changeset/<random-name>.md`, for example:

```md
---
"@altasystem/sdk": minor
---

`alta lint` reports the line of each error.
```

Which packages: `@altasystem/sdk` (`packages/sdk`), `@altasystem/cli` (`tools/cli`), `@altasystem/ui-core`
(`packages/ui-core`), `@altasystem/ui` (`packages/ui`). The game, the desktop app and the docs site keep their own
version and `CHANGELOG.md`: no changeset for them.

The packages move in two pairs that always share one version: `@altasystem/sdk` with `@altasystem/cli`, and
`@altasystem/ui-core` with `@altasystem/ui`. A changeset for one bumps both. The "Version packages" pull request also
updates the constants `SDK_VERSION` (`packages/sdk/src/index.ts`) and `VERSION` (`packages/ui-core/src/index.ts`)
(`scripts/oss/version-packages.mjs`).

- **patch**: a fix, no change to what a user writes or calls.
- **minor**: something new that existing users do not have to change for (a new field, a new command).
- **major**: something existing users must change for. Before 1.0, a breaking change is a minor bump, said plainly
  in the line.

No changeset is needed for a change users cannot see (tests, internal refactoring, docs only). CI reminds you when a
package changed without one; it never blocks the pull request.

You do not edit `CHANGELOG.md` files or versions by hand: a maintainer merges the "Version packages" pull request,
which collects every changeset. How releases are published: `docs/oss/RELEASE-PROCESS.md`.
