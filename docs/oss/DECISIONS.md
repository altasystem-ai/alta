# Decisions for the owner

Each section is a decision that only the owner can take before the repository opens. The recommendation comes first,
then the options or the page that holds them. The owner answered on 2026-12-06: each answer is under "Owner's answer". A decision marked
**pending** is still open. Every document of the repository is written so that the answer is a one-line change (a placeholder, a
flag, a field rewritten by a script).

## D1. How the repository becomes public

**Recommendation: publish a snapshot**: a new public repository whose first commit is the reviewed tree, and keep
this repository private as the archive. It needs no history rewrite, and leaves out the internal history (team notes,
plans, machine names, worktree branches) that nobody has reviewed line by line.

| Option | For | Against |
|---|---|---|
| A. Snapshot into a new public repository (recommended) | no rewrite; the secrets audit only has to clear the tree; a clean first impression | history and blame are lost for outsiders; two repositories to keep apart afterwards |
| B. Make this repository public as it is | keeps history, simplest | every past commit, branch and pull request becomes public for ever; any secret found in history forces C |
| C. Rewrite history, then make it public | keeps most history | destructive, breaks every clone and worktree, easy to get wrong |

Whatever the choice: rotate any credential the secrets audit finds, even if it is later removed.

Owner's answer (2026-12-06): **yes, option A.** The reviewed tree is snapshotted into a new public repository;
the owner creates that repository. This repository stays private as the archive. The public repositories live in the
GitHub organisation **`altasystem-ai`**: the code in `altasystem-ai/alta`, the charts catalogue in
`altasystem-ai/charts`. Hosts: docs at `docs.altasystem.ai`, the catalogue at `charts.altasystem.ai`, the game's site
at `world.altasystem.ai` (`os.altasystem.ai` redirects there), the worlds on `*.altaworlds.com`.
Since then (2026-12-06): the charts repository is `altasystem-ai/registry`, served at `registry.altasystem.ai`; `os.altasystem.ai`
is Alta OS's own address.

Left out of the snapshot (the opening checklist):
- `cloud/` and `marketing/` (private, D2);
- `docs/archive/`, `HANDOFF.md`, `docs/PLAN*.md`, `docs/STATUS.md`, `docs/DOCS-V2.md`, `docs/ONBOARDING-V2.md`,
  `docs/oss/audit/` (internal history and notes, not reviewed line by line);
- `cloud/supabase/.temp/` (no longer tracked, M2);
- anything `.gitignore` covers.

## D2. What is open and what stays private

**Recommendation**: open the formats, SDK, CLI, UI kit, core, server, game, engine, modules, core agents, desktop
app code, docs and examples; keep the cloud control plane, billing, marketing and internal planning private. Full
table, the files to review, and what breaks if `cloud/` is cut out: [OPEN-PRIVATE-SPLIT.md](OPEN-PRIVATE-SPLIT.md).

Owner's answer (2026-12-06): **`cloud/` and `marketing/` stay private**; everything else follows the
recommendation. The D1 snapshot leaves both folders out (list under D1). (Earlier the same day: the marketing plan
stays internal, `cloud/` under discussion; settled at 03:42.)

## D3. Licence

**Recommendation**: the format pages under CC-BY-4.0; schemas, SDK, CLI, UI kit, core, server, game, engine,
modules and core agents under Apache-2.0; the cloud part private (or FSL-1.1-ALv2 if it should be visible); a
separate licence for art and universe texts; a trademarks page. Options, costs and the one-command switch:
[LICENSING.md](LICENSING.md). Also settle the Apache-2.0 `LICENSE` files of two modules whose `chart.json` says MIT.

Owner's answer (2026-12-06): **Apache-2.0** for the standard (format texts and schemas in `docs/standards/`),
`packages/sdk`, `tools/cli` and `packages/ui*` (and `core/`, which they bundle); **FSL-1.1-ALv2** (Functional Source
License, each version becomes Apache-2.0 two years later) for the engine, the game (`client/`, `content/`) and the
server, so that hosting the service as a product stays Alta's. Applied: the map in the root `LICENSE`, the full texts
in `LICENSES/` and in each folder, the `license` fields; details in [LICENSING.md](LICENSING.md). (Earlier the same
day: pending, the same intent.)

## D4. DCO or CLA

**Recommendation: DCO now**, checked in CI. Switch a part to a CLA only if it ends under a licence that needs
relicensing rights (FSL, commercial, dual), and before the first outside merge into it. See
[LICENSING.md](LICENSING.md#dco-or-cla).

Owner's answer (2026-12-06): **a CLA, not the DCO.** [CLA.md](../../CLA.md) (individual and corporate, to be
read by a lawyer), checked by `.github/workflows/cla.yml` (off until `CLA_CHECK_ENABLED` is set); the DCO workflow is
archived.

## D5. Public name

**Recommendation**: keep "Agent Charts" for the format, described as "the open package format for personal agents";
a separate catalogue name ("Chartroom" or "Portolan") only if needed; replace the "Helm for agents" tag line with a
comparison sentence. Candidates and checks to run: [NAMING.md](NAMING.md).

Owner's answer (2026-12-06): **three names.**
- **Agent Charts**: the format and the standard (`alta.chart`).
- **Alta World**: the game (called "World of Claw" until now).
- **Alta OS**: the engine (owner, 2026-12-06 05:09: "Alta OS" everywhere rather than the longer "Alta System OS"; Alta System stays the company).

The "Helm for agents" tag lines are replaced by the comparison sentences listed in
[DOCS-AUDIT.md](DOCS-AUDIT.md#helm-in-the-repository-for-decision-d5). Package names (`@altasystem/*`), file paths,
ids, URLs, the repository folder and the desktop app's bundle id are not renamed.

## D6. Chart ids and publishers

**Recommendation**: keep flat ids in `alta.chart/0.1`, first come first served in the public index, with the
publisher recorded next to the id; reserve `publisher/id` for `alta.chart/0.2`. Reserved prefixes: `alta-`, `core-`,
`openclaw-`, `claude-`, `official-`. An id stays reserved 30 days after withdrawal. See
[MARKETPLACE-MODERATION.md](MARKETPLACE-MODERATION.md#ids).

Owner's answer (2026-12-06): **yes.** Flat ids, first come first served, publisher recorded; reserved
prefixes `alta-`, `core-`, `openclaw-`, `claude-`, `official-` (enforced by `alta lint`, the index builder and the
charts repository's `check-pr`). The standard and the marketplace are labelled **alpha** for now.

## D7. Signing

**Recommendation**: Ed25519 keys and DSSE envelopes carrying an in-toto statement, verified offline by
`alta verify`; add keyless signing (Sigstore) later, only for the official charts repository's CI.

| Option | For | Against |
|---|---|---|
| Ed25519 + DSSE / in-toto, keys listed per publisher in the index (recommended now) | offline, no dependency (Node's own crypto), works for a chart shared outside any index | key management is on authors; revocation is a list in the index |
| Sigstore keyless (cosign, Fulcio, Rekor) | no keys to keep, identity is the CI workflow, public transparency log | needs the network to sign and to verify fully; a heavy dependency for a small CLI |
| minisign | tiny, simple | its own format, no provenance statement |

Build provenance comes later from the code host's artifact attestations and npm provenance, once the repositories
are public.

Owner's answer (2026-12-06): **delegated; the recommendation is adopted.** Ed25519 + DSSE / in-toto now;
Sigstore keyless later, for the official charts repository's CI only.

Where the official key lives:
- **Generation**: by the owner, offline, on a machine without network (Ed25519 through `node:crypto`), never by an
  agent or in CI.
- **Private key**: stored only (1) as the secret of a GitHub environment restricted to the `main` branch of the
  official charts repository (used by the index signing workflow, with required reviewers on that environment), and
  (2) as an offline backup (encrypted, on removable media kept by the owner). Never in a repository, a home folder,
  a chat, or anywhere an agent can read it.
- **Public key**: committed in the charts repository (and listed in the index's publisher keys), so that
  `alta repo add --key` and `alta verify` work offline.

Rotation (yearly, or at once if the key may have leaked):
1. Generate the new key pair offline.
2. Publish the new public key next to the old one in the index (both valid), and announce it.
3. Replace the environment secret with the new private key; sign the next index with it.
4. After a transition window (30 days for a planned rotation, none for a leak), move the old key to the revoked list
   of the index. A leaked key is revoked at once: every signature made with it is refused.
5. Keep the old public key in the archive; destroy the old private key's backup only once the revocation is
   published.

## D8. Marketplace business model

**Recommendation**: free now. Later, Stripe Connect with Express accounts, destination charges, Alta as the platform
taking an application fee; licences in the existing `alta.license/0.2` format. To settle before any code: fee
percentage, merchant of record, refund window, minimum payout, whether paid charts must be source-visible, European
marketplace obligations. Design: [MARKETPLACE-PAID.md](MARKETPLACE-PAID.md).

Owner's answer (2026-12-06): **yes, but not a priority.** The design in
[MARKETPLACE-PAID.md](MARKETPLACE-PAID.md) is kept; no code now.

## D9. Contribution governance

**Recommendation**: maintainers approve through code owners; CI is the gate; an AI reviewer may comment on public
pull requests when a maintainer asks, and never approves or merges; it stays a mandatory gate only in the owner's
private repository. Squash merge, merge queue, linear history. To decide: the first maintainers, whether AI review is
enabled (it needs an API key stored as a repository secret), the open pull request cap per author (proposed: 5). See
[GOVERNANCE.md](../../GOVERNANCE.md) and [MAINTAINERS.md](../../MAINTAINERS.md).

Owner's answer (2026-12-06): **first maintainers: Cedric and Maxime** (their handles on the repository host
are `TODO(owner)` in [MAINTAINERS.md](../../MAINTAINERS.md)). An idea is recorded as a proposal in
[GOVERNANCE.md](../../GOVERNANCE.md#proposal-pull-requests-opened-by-a-customers-system): a customer's own system,
when it detects a problem with a chart, may open a pull request in the standard format (for example through an
`alta report --pr` command), with the owner of that system agreeing first. No code yet.

## D10. Telemetry

**Recommendation: none.** The CLI makes a network request only when the person types a command that needs one. If
numbers are wanted later, read them from the hosting service, never from the client. See
[TELEMETRY.md](TELEMETRY.md).

Owner's answer (2026-12-06): **optional, minimal telemetry with PostHog**: off until the person answers, a closed
list of events, an anonymous random install id, `DO_NOT_TRACK=1` honoured. The question is asked once, "Yes" focused by
default (Enter answers yes: an explicit action, not a pre-ticked box), "No" one key away; skipped, nothing is sent;
changeable later (game settings, `alta telemetry`). The CLI asks at its first interactive run only; in CI or without a
terminal it never asks and stays off. Field by field in [TELEMETRY.md](TELEMETRY.md).

## D11. Things only the owner can do before opening

- Run and read the secrets audit; rotate anything found.
- Answer D1 to D10.
- Legal check of the names ("World of Claw" next to a famous game title; "Claw" next to OpenClaw: ask OpenClaw's
  maintainers).
- Create the npm organisation, enable two-factor authentication and trusted publishing.
- Create the public charts repository.
- Apply the proposed repository rules (branch protection, required checks).
- Write the `security@…` and `conduct@…` addresses into the placeholders marked `TODO(owner)`, and appoint the
  maintainers and conduct contacts.

Owner's answer (2026-12-06): on the secrets audit, **M2 go**: `cloud/supabase/.temp/` is removed from the
index (the files stay on disk, ignored; history keeps them, and the D1 snapshot leaves them out). **M3**: the owner
does not know whether the value in `tests/signing.test.ts` is a real issuer id (recommendation: treat it as possibly real and replace
it with an obviously fake value before the snapshot). The other items stay with the owner.
