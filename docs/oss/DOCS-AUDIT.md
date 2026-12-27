# Docs audit

Every hand-written English page of `docs-site/` scored against one checklist, before and after the docs pass of
2026-12-06. The French twin of each page is checked by `fr`, by `register` and by `tests/docs-site.test.ts` (same
headings, same anchors). Generated reference pages (`reference/advanced/`) are left out: their generator is what is
reviewed.

Run it again with `node docs-site/scripts/audit.mjs` (a table) or `--json`. It reads only.

## Score

| | Pages | Checks passed | Pages with full marks |
|---|---|---|---|
| Before (`oss/integration`, morning of 2026-12-06) | 107 | 595 / 674 (88 %) | 43 |
| After (this branch, merged with `oss/integration`) | 147 | 875 / 906 (97 %) | 116 |
| Before the pass of 2026-12-15 (`main` at `3b1ef86`) | 146 | 819 / 863 (95 %) | 103 |
| After the pass of 2026-12-15 | 149 | 1155 / 1162 (99 %) | 142 |

The two passes do not count the same checks: the second one added `desc` and `register`, and fixed `meta`, which
passed on every page. The tables below this section describe the first pass.

### The pass of 2026-12-15

What it changed: a quickstart that needs only the CLI and ends in about five minutes, with the install on a Mac in a
page of its own (`start/first-install`); a glossary (`reference/glossary`); a guide for bundles
(`charts/guides/bundle`, replayed by `gen-bundle.mjs`); French pages that address nobody; one word per thing for the
store, a charts repository and the community registry; `llms.txt` that opens with the rules for an agent, one file
per section, and a Markdown twin linked from every page; a 404 page that lists the pages asked most, and redirects
for guessed addresses.

Seven checks still fail, on seven pages:

| Page | Check | Why it is left |
|---|---|---|
| `changelog.md` | `words` | the page is the root `CHANGELOG.md`, whose history says "marketplace" and "Catalogue" |
| `charts/guides/business-agent.md`, `charts/tour.md`, `recipes/validate-from-node.md` | `output` | an output block typed by hand: each needs a generator, as `gen-services.mjs` and `gen-bundle.mjs` do |
| `contribute/security.md` | `command` | no command to run: by design |
| `index.md` | `lead` | the landing page is a hero: by design |
| `reference/standards/executors.md` | `words` | "login" is in the engine's own description of two executors |

Failed checks, by kind:

| Check | Before | After | What is left |
|---|---|---|---|
| `meta` | 23 | 0 | the site now sets a page's description from its lead when the front matter has none |
| `next` | 21 | 4 | the four hand-written UI pages that came from `main` (quickstart, theming, secrets, rail) |
| `output` | 23 | 21 | guides and recipes whose output blocks are still typed by hand (list below) |
| `words` | 8 | 1 | `reference/standards/executors.md`: "OpenClaw's own login" names OpenClaw's command, kept |
| `lead` | 3 | 2 | the landing page (a hero) and the changelog (a list): both by design |
| `command` | 1 | 3 | `charts/guides/from-helm.md` (a comparison table), `contribute/security.md` (no command to run) and `charts/guides/catalog.md` (a window of the game): all by design |

## The checklist

A check that does not apply to a page's type is left out of its score.

| Check | The page… |
|---|---|
| `type` | declares its type in its front matter: tutorial, guide, concept, reference, index or landing |
| `lead` | says the outcome first, in a paragraph right under the title |
| `meta` | has a description for search engines, link previews and the index for agents (`llms.txt`): in its front matter, or its lead, which the site takes when the front matter has none |
| `desc` | keeps its front matter description, when it has one, to 160 characters at most: what a search result and a link preview show whole |
| `command` | (tutorials and guides) shows a block to copy within its first screen: a command, or the file the guide edits |
| `output` | draws every output block from a real run (an `<!-- example: … -->` marker, or a page a generator writes), never typed by hand |
| `next` | (all but references) ends on a next step |
| `fr` | has its French twin |
| `register` | has a French twin that addresses nobody: no "tu", no "vous", in its text, its title, its description and the words of its components (the errors page, which quotes the words, is left out) |
| `words` | uses one word per thing (glossary below) and no internal name |

Beyond what the script checks, every new or moved page was also read for: one task per guide, numbered `<Steps>`,
a `<Prereqs>` box when something is needed first, exit codes said when a command can fail, and the same order in
English and French.

## Glossary

One word per thing, in English and in French. The French addresses nobody: no "tu", no "vous", instructions in the
infinitive ("Lancer la commande"), descriptions impersonal ("La commande affiche…"); the `register` check and
`tests/docs-spaces.test.ts` hold every French page to it. "Un chart" is masculine. English keeps "you".

| Use | Not | French |
|---|---|---|
| digest | fingerprint, hash (in prose) | empreinte |
| sign-in | login, log in | connexion |
| catalog | catalogue | catalogue |
| chart (an Agent Chart), module (a built-in chart) | plugin, add-on | un chart, un module |
| plugin (an Agent Plugin: skills and MCP servers in the open format) | extension, add-on; "plugin" for a chart | un plugin |
| store (the public listing of charts, at `registry.altasystem.ai`) | marketplace (in prose; the addresses under `/marketplace/` stay), market place | store |
| charts repository, repository (what anyone can host) | registry (in prose, except in `registry.altasystem.ai` and "the community registry", the GitHub repository that feeds the store) | dépôt de charts, dépôt |
| owner (of the machine) | user, admin | propriétaire, la personne |
| plan card | confirmation dialog | carte de plan |
| locality: `local`, `local-first`, `cloud` | offline mode | `local`, `local-first`, `cloud` |
| online service (`external.services`) | third party, integration | service en ligne |

No internal name (work package ids, "lot", "plan", "gap", "wave") in a page an author or a player reads: the
`words` check and `tests/docs-site.test.ts` (jargon) both refuse them.

## Information architecture

Seven top sections, in the order a person meets them, each a tab with its own sidebar (`docs-site/.vitepress/nav.ts`):

**Get started** · **Agent Charts** · **Marketplace** · **Build worlds** · **UI components** · **Reference** ·
**Contribute**

- Every page is reachable in two clicks: tab, then sidebar. `tests/docs-site.test.ts` fails on an orphan.
- At 960 px and below, VitePress folds the last tabs into the "⋯" menu: checked in the browser, nothing is lost.
- `llms.txt` and `llms-full.txt` follow the same seven sections.

## Duplicates and merges

| Before | After | Redirect (301, `docs-site/public/_redirects`) |
|---|---|---|
| `charts/guides/publish` and `guides/store/publish-git`: two guides for one task | `marketplace/publish` | both, EN and FR; the old `charts/guides/publish` is in `docs/archive/2026-12-06/docs-site/` |
| `guides/store/data-chart` | `charts/guides/quest-pack` | EN and FR, and the older `guides/store/data-item`, `guides/article-store` |
| `guides/store/agent-chart` | `charts/guides/business-agent` | EN and FR, and the older `guides/store/agent-item` |
| `concepts/store-and-trust` | `marketplace/badges` | EN and FR |
| `guides/publier-depuis-git` (older redirect) | `marketplace/publish` | updated so no redirect chains |
| first drafts of `ui/index`, `ui/tokens`, `ui/themes`, `ui/components` | the generated UI pages from `main` (`ui/…`, `ui/components/…`) | none needed (the drafts never shipped); drafts in `docs/archive/2026-12-06/docs-site-ui-draft/` |

Kept apart on purpose: `charts/guides/share` (sharing a chart file by hand) and `marketplace/publish` (through a
repository); `concepts/consent` (the idea) and `marketplace/badges` (what a badge means).

## New pages (English and French)

- Agent Charts: `charts/concepts/locality`, `charts/guides/declare-services`, `charts/guides/catalog` (the Catalog
  window of the game: key H, filters, the pull command, when Install is offered). The quickstart shows locality and the
  consent step (risk level, then what goes online), drawn from `alta template --renderer game --json`.
- Marketplace: `marketplace/` (overview), `find-and-install`, `add-a-repository`, `publish`, `review`,
  `run-a-repository`, `badges`, `report`. Every command is replayed by `docs-site/scripts/gen-marketplace.mjs` against
  the example repository served on 127.0.0.1 and signed with the docs' example key; `tests/docs-snippets.test.ts`
  checks that the commands on each page are the replayed ones, in order, in both languages.
- Contribute: `contribute/` and `pull-request`, `docs`, `standards`, `governance`, `security`.
- `reference/standards/chart.md`: sections "Online services" and "Publisher".

## Output blocks still typed by hand

These guides and recipes show an output that no generator replays yet. Each is correct today (read against a run),
but nothing fails when the CLI changes. Next step: give each a generator, as `gen-services.mjs` does.

`charts/guides/business-agent.md`, `charts/guides/quest-pack.md`, `guides/cinematics/scene.md`,
`guides/missions/send-agent.md`, `guides/onboarding/variant.md`, `guides/quests/create-pack.md`,
`guides/quests/daily-repeatable.md`, `guides/quests/per-os.md`, `guides/quests/prove-with-checks.md`,
`guides/quests/resources.md`, `guides/quests/run-actions.md`, `guides/quests/sign-in-step.md`,
`guides/tools/connect-mcp.md`, `guides/tools/validate-ci.md`, `guides/universes/create.md`,
`recipes/chart-digest.md`, `recipes/daily-at-4am.md`, `recipes/generate-quests.md`, `recipes/pin-commit.md`,
`recipes/translate-pack.md`, `recipes/validate-from-node.md`.

## Commands that exit 3

No page tells a person to run a command that exits 3 ("not in this version") without saying so. The only ones left
are `alta mcp --world` and the reserved genres of `alta new`; `reference/cli/index.md` lists exit code 3, and no
page runs them. `alta rollback` exists since the release lifecycle landed (`reference/cli/rollback.md`).

## "Helm" in the repository (for decision D5)

Comparing to Helm is nominative use; naming our product after it ("Helm for agents") is the risk D5 is about. Nothing
below was changed for D5. Rows of `from-helm.md` were fixed because they were false: it said adding a repository from
the command line was not in this version (`alta repo add` exists), and `helm rollback` / `helm show` now map to
`alta rollback` and `alta chart inspect`.

| File | Line | Today | Proposed |
|---|---|---|---|
| `docs-site/charts/index.md` | 19 | `## Helm for agents` | `## A package, your values, a running agent` |
| `docs-site/charts/index.md` | 21 | "Helm made one idea ordinary: a package, plus your values, gives a running system. Agent Charts bring that idea to agents…" | "A package plus your values gives a running system: package managers made that ordinary. Agent Charts bring it to agents…" |
| `docs-site/charts/index.md` | 65 | "[Coming from Helm](…): the same ideas, side by side." | keep (nominative: the guide is for Helm users) |
| `docs-site/fr/charts/index.md` | 19 | `## Helm, pour les agents` | `## Un paquet, tes valeurs, un agent qui tourne` |
| `docs-site/fr/charts/index.md` | 21 | "Helm a rendu une idée banale…" | "Un paquet plus tes valeurs donne un système qui tourne : les gestionnaires de paquets ont rendu ça banal. Les Agent Charts l'apportent aux agents…" |
| `docs-site/fr/charts/index.md` | 65 | "[Si tu viens de Helm](…)" | keep |
| `docs-site/charts/guides/from-helm.md` | 2, 4, 7, 9, 11, 21–31 | title, description, comparison table (`helm create` … `helm show`) | keep: a comparison for people who know Helm; add once, under the title, "Helm is a project of the Cloud Native Computing Foundation; Alta OS is not affiliated with it." |
| `docs-site/fr/charts/guides/from-helm.md` | same | same | keep, with "Helm est un projet de la Cloud Native Computing Foundation ; Alta OS n'y est pas affilié." |
| `docs-site/.vitepress/nav.ts` | 71 | sidebar item "Coming from Helm" / "Si tu viens de Helm" | keep |
| `docs/standards/alta-chart-0.2.md` (and its generated spec page) | 1007 | "The words are Helm's: a chart, its values, a release and its revision, a repo." | "The words are the ones package managers use (Helm's among them): a chart, its values, a release and its revision, a repository." |
| `docs/standards/alta-index-0.1.md` (and its generated spec page) | 16 | "It follows Helm's chart repository (`index.yaml`…)" | keep (a technical reference to a format) |
| `tools/cli/src/main.ts` | 1 | code comment "in Helm's words" | "in a package manager's words" (code comment, nobody reads it as a claim) |
| `tools/cli/src/release.ts` | 1 | code comment "in Helm's words" | same |
| `CHANGELOG.md` | 19, 37 | links to "Coming from Helm" | keep (history) |
| `HANDOFF.md` | 47 | "CLI à la Helm" (internal) | keep (internal file, not published in the docs) |
| `docs/oss/NAMING.md`, `DECISIONS.md`, `LICENSING.md`, `audit/*` | | the analysis itself | keep |

## Every page, before and after

"new": the page did not exist before this pass. A moved page shows its old address.

| Page | Type | Before | After | Still failing |
|---|---|---|---|---|
| `changelog.md` | reference | 4/5 | 4/5 | lead |
| `charts/concepts/anatomy.md` | concept | 6/6 | 6/6 |  |
| `charts/concepts/conditions.md` | concept | 6/6 | 6/6 |  |
| `charts/concepts/dependencies.md` | concept | 6/6 | 6/6 |  |
| `charts/concepts/from-chart-to-quests.md` | concept | 7/7 | 7/7 |  |
| `charts/concepts/locality.md` | concept | new | 6/6 |  |
| `charts/concepts/parts.md` | concept | 6/6 | 6/6 |  |
| `charts/concepts/proofs.md` | concept | 6/6 | 6/6 |  |
| `charts/concepts/repairs.md` | concept | 6/6 | 6/6 |  |
| `charts/concepts/sign-ins.md` | concept | 6/6 | 6/6 |  |
| `charts/concepts/trust.md` | concept | 6/6 | 6/6 |  |
| `charts/concepts/values.md` | concept | 6/6 | 6/6 |  |
| `charts/guides/agent.md` | guide | 7/7 | 7/7 |  |
| `charts/guides/business-agent.md` | guide | 7/8 (was `guides/store/agent-chart.md`) | 7/8 | output |
| `charts/guides/catalog.md` | guide | new | 6/7 | command |
| `charts/guides/declare-services.md` | guide | new | 8/8 |  |
| `charts/guides/from-helm.md` | guide | 6/7 | 6/7 | command |
| `charts/guides/module.md` | guide | 7/7 | 7/7 |  |
| `charts/guides/quest-pack.md` | guide | 7/8 (was `guides/store/data-chart.md`) | 7/8 | output |
| `charts/guides/repairs.md` | guide | 7/7 | 7/7 |  |
| `charts/guides/share.md` | guide | 7/7 | 7/7 |  |
| `charts/index.md` | index | 5/5 | 5/5 |  |
| `charts/quickstart.md` | tutorial | 8/8 | 8/8 |  |
| `charts/reference.md` | reference | 4/5 | 5/5 |  |
| `concepts/consent.md` | concept | 5/6 | 6/6 |  |
| `concepts/do-it.md` | concept | 5/6 | 6/6 |  |
| `concepts/index.md` | index | 4/5 | 5/5 |  |
| `concepts/platforms.md` | concept | 5/6 | 6/6 |  |
| `concepts/quests-and-proof.md` | concept | 5/6 | 6/6 |  |
| `concepts/standards-and-versions.md` | concept | 5/6 | 6/6 |  |
| `concepts/universes.md` | concept | 5/6 | 6/6 |  |
| `concepts/world-model.md` | concept | 5/6 | 6/6 |  |
| `contribute/docs.md` | guide | new | 7/7 |  |
| `contribute/governance.md` | concept | new | 6/6 |  |
| `contribute/index.md` | index | new | 5/5 |  |
| `contribute/pull-request.md` | guide | new | 7/7 |  |
| `contribute/security.md` | guide | new | 6/7 | command |
| `contribute/standards.md` | guide | new | 7/7 |  |
| `guides/cinematics/scene.md` | guide | 7/8 | 7/8 | output |
| `guides/index.md` | index | 3/5 | 5/5 |  |
| `guides/missions/send-agent.md` | guide | 7/8 | 7/8 | output |
| `guides/onboarding/variant.md` | guide | 7/8 | 7/8 | output |
| `guides/quests/create-pack.md` | guide | 7/8 | 7/8 | output |
| `guides/quests/daily-repeatable.md` | guide | 7/8 | 7/8 | output |
| `guides/quests/do-it-step.md` | guide | 8/8 | 8/8 |  |
| `guides/quests/per-os.md` | guide | 7/8 | 7/8 | output |
| `guides/quests/prove-with-checks.md` | guide | 7/8 | 7/8 | output |
| `guides/quests/resources.md` | guide | 6/8 | 7/8 | output |
| `guides/quests/run-actions.md` | guide | 7/8 | 7/8 | output |
| `guides/quests/sign-in-step.md` | guide | 6/8 | 7/8 | output |
| `guides/tools/connect-mcp.md` | guide | 6/8 | 7/8 | output |
| `guides/tools/validate-ci.md` | guide | 7/8 | 7/8 | output |
| `guides/universes/create.md` | guide | 7/8 | 7/8 | output |
| `index.md` | landing | 4/5 | 4/5 | lead |
| `marketplace/add-a-repository.md` | guide | new | 8/8 |  |
| `marketplace/badges.md` | concept | 4/6 (was `concepts/store-and-trust.md`) | 6/6 |  |
| `marketplace/find-and-install.md` | tutorial | new | 8/8 |  |
| `marketplace/index.md` | concept | new | 6/6 |  |
| `marketplace/publish.md` | guide | 6/8 (was `guides/store/publish-git.md`, `charts/guides/publish.md`) | 8/8 |  |
| `marketplace/report.md` | guide | new | 7/7 |  |
| `marketplace/review.md` | concept | new | 6/6 |  |
| `marketplace/run-a-repository.md` | guide | new | 8/8 |  |
| `quickstart.md` | tutorial | 8/8 | 8/8 |  |
| `recipes/agent-writes-pack.md` | guide | 6/7 | 7/7 |  |
| `recipes/chart-digest.md` | guide | 6/8 | 7/8 | output |
| `recipes/ci-github-actions.md` | guide | 6/7 | 7/7 |  |
| `recipes/daily-at-4am.md` | guide | 6/8 | 7/8 | output |
| `recipes/editor-schemas.md` | guide | 6/7 | 7/7 |  |
| `recipes/generate-quests.md` | guide | 6/8 | 7/8 | output |
| `recipes/index.md` | index | 4/5 | 5/5 |  |
| `recipes/pin-commit.md` | guide | 6/8 | 7/8 | output |
| `recipes/step-per-system.md` | guide | 6/7 | 7/7 |  |
| `recipes/translate-pack.md` | guide | 6/8 | 7/8 | output |
| `recipes/validate-from-node.md` | guide | 6/8 | 7/8 | output |
| `reference/cli/attest.md` | reference | new | 5/5 |  |
| `reference/cli/chart.md` | reference | 6/6 | 6/6 |  |
| `reference/cli/dev.md` | reference | 6/6 | 6/6 |  |
| `reference/cli/index.md` | index | 4/5 | 5/5 |  |
| `reference/cli/install.md` | reference | 5/5 | 5/5 |  |
| `reference/cli/lint.md` | reference | 6/6 | 6/6 |  |
| `reference/cli/new.md` | reference | 6/6 | 6/6 |  |
| `reference/cli/package.md` | reference | 6/6 | 6/6 |  |
| `reference/cli/publish.md` | reference | 6/6 | 6/6 |  |
| `reference/cli/pull.md` | reference | 5/5 | 5/5 |  |
| `reference/cli/repairs.md` | reference | 5/5 | 5/5 |  |
| `reference/cli/repo.md` | reference | 6/6 | 6/6 |  |
| `reference/cli/rollback.md` | reference | new | 5/5 |  |
| `reference/cli/schemas.md` | reference | 6/6 | 6/6 |  |
| `reference/cli/search.md` | reference | 6/6 | 6/6 |  |
| `reference/cli/status.md` | reference | 6/6 | 6/6 |  |
| `reference/cli/template.md` | reference | 6/6 | 6/6 |  |
| `reference/cli/uninstall.md` | reference | 5/5 | 5/5 |  |
| `reference/cli/upgrade.md` | reference | 5/5 | 5/5 |  |
| `reference/cli/verify.md` | reference | new | 5/5 |  |
| `reference/errors.md` | reference | 4/6 | 6/6 |  |
| `reference/index.md` | index | 4/5 | 5/5 |  |
| `reference/mcp/consent.md` | reference | 4/5 | 5/5 |  |
| `reference/mcp/index.md` | index | 4/5 | 5/5 |  |
| `reference/mcp/setup.md` | reference | 4/5 | 5/5 |  |
| `reference/mcp/tools.md` | reference | 4/5 | 5/5 |  |
| `reference/mcp/views.md` | reference | 4/5 | 5/5 |  |
| `reference/sdk/explain.md` | reference | 5/6 | 6/6 |  |
| `reference/sdk/index.md` | index | 3/5 | 5/5 |  |
| `reference/sdk/pack.md` | reference | 5/6 | 6/6 |  |
| `reference/sdk/scaffold.md` | reference | 5/6 | 6/6 |  |
| `reference/sdk/schemas.md` | reference | 5/6 | 6/6 |  |
| `reference/sdk/steps.md` | reference | 5/6 | 6/6 |  |
| `reference/sdk/types.md` | reference | 4/5 | 5/5 |  |
| `reference/sdk/validate.md` | reference | 5/6 | 6/6 |  |
| `reference/standards/chart.md` | reference | 5/5 | 5/5 |  |
| `reference/standards/checks.md` | reference | 4/5 | 5/5 |  |
| `reference/standards/cinematics.md` | reference | 5/5 | 5/5 |  |
| `reference/standards/closed-lists.md` | reference | 4/5 | 5/5 |  |
| `reference/standards/executors.md` | reference | 3/5 | 4/5 | login → sign-in |
| `reference/standards/index.md` | index | 4/5 | 5/5 |  |
| `reference/standards/mission.md` | reference | 5/5 | 5/5 |  |
| `reference/standards/onboarding.md` | reference | 5/5 | 5/5 |  |
| `reference/standards/quests.md` | reference | 5/5 | 5/5 |  |
| `reference/standards/support.md` | reference | 5/5 | 5/5 |  |
| `reference/standards/universe.md` | reference | 5/5 | 5/5 |  |
| `start/agents.md` | guide | 7/7 | 7/7 |  |
| `start/how-it-works.md` | concept | 5/6 | 6/6 |  |
| `start/install.md` | tutorial | 6/7 | 7/7 |  |
| `troubleshooting.md` | reference | 5/6 | 6/6 |  |
| `ui/components/achievement-toast.md` | reference | new | 5/5 |  |
| `ui/components/agreement.md` | reference | new | 5/5 |  |
| `ui/components/choice-group.md` | reference | new | 5/5 |  |
| `ui/components/condition.md` | reference | new | 5/5 |  |
| `ui/components/index.md` | reference | new | 5/5 |  |
| `ui/components/narrator-line.md` | reference | new | 5/5 |  |
| `ui/components/plan-card.md` | reference | new | 5/5 |  |
| `ui/components/proof-badge.md` | reference | new | 5/5 |  |
| `ui/components/provider.md` | reference | new | 5/5 |  |
| `ui/components/quest-rail.md` | reference | new | 5/5 |  |
| `ui/components/resource-gate.md` | reference | new | 5/5 |  |
| `ui/components/run-progress.md` | reference | new | 5/5 |  |
| `ui/components/secret-field.md` | reference | new | 5/5 |  |
| `ui/components/signin.md` | reference | new | 5/5 |  |
| `ui/components/step-chain.md` | reference | new | 5/5 |  |
| `ui/components/unlock-tags.md` | reference | new | 5/5 |  |
| `ui/components/values-form.md` | reference | new | 5/5 |  |
| `ui/index.md` | index | new | 5/5 |  |
| `ui/quickstart.md` | tutorial | new | 6/7 | next |
| `ui/rail.md` | guide | new | 6/7 | next |
| `ui/secrets.md` | concept | new | 5/6 | next |
| `ui/theming.md` | guide | new | 6/7 | next |
| `ui/tokens.md` | reference | new | 5/5 |  |
