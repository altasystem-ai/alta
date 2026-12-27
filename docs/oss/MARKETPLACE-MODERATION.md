# Catalogue moderation (design)

How charts get into a public catalogue, what the badges mean, and how a chart is reported and withdrawn. This is the
design; the public charts repository exists since, [altasystem-ai/registry](https://github.com/altasystem-ai/registry), and
its own `MODERATION.md`, `REVIEWING.md` and `PUBLISHING.md` (kept here in `registry/`) hold the rules that apply. Where the
two differ, they win. Roles are defined in [GOVERNANCE.md](../../GOVERNANCE.md).

## Where charts live

Third-party charts never come into this repository. They go to a separate public charts repository:

```
charts/<chart id>/                 a chart kept in the repository itself (small and official charts)
sources/<chart id>.json            or a pointer to the author's repository: { git, commit, ref?, path?, sha256 }
publishers/<publisher id>.json     { id, name, url?, the publisher's handle on the host, keys: [...] }
index.json, index.json.sig         generated on the default branch by CI only; a pull request that touches them is refused
```

The index format (`alta.index/0.1`) lists every chart, every version with its digest, source, licence, locality,
services, capabilities, computed risk, audit status, attestations and, if any, the reason it was withdrawn.

## Ids

- Flat ids (`^[a-z][a-z0-9-]{1,40}$`), first come, first served, with the publisher recorded next to the id.
- Reserved prefixes: `alta-`, `core-`, `openclaw-`, `claude-`, `official-`.
- An id stays reserved after it is withdrawn, so that nobody takes it over to reach existing installs.
- `publisher/id` names are planned for a later version of the chart format.

## Badges

Few, each backed by data that anyone can check. Never the word "safe".

| Badge | Means | Backed by |
|---|---|---|
| Official | written and maintained by Alta System | an official repository, signed with Alta's key |
| Verified | the publisher's identity was checked and a maintainer reviewed this version | publisher tier `verified`, and a signed review attestation on this version |
| Community | passed the automated checks; nobody at Alta read it | pinned commit and digest, audit status |
| Withdrawn / Deprecated | taken down, or replaced by another chart | the `withdrawn` and `deprecated` fields of the index |

## Submission and review

1. The publisher opens a pull request adding `charts/<id>/` or `sources/<id>.json` (and, the first time,
   `publishers/<publisher id>.json`).
2. CI runs, with no secret:
   1. `alta lint --strict`: schema, floors, the privacy rules of a shareable chart, the locality floor;
   2. digest: clone the source at the pinned commit, recompute the tree digest, refuse any difference;
   3. file-type gate: only text, images of the allowed types, JSON; no executable bit, no archive, no binary;
   4. text heuristics (findings never quote the text): hidden or bidirectional Unicode, zero-width characters, long
      encoded blobs, shell pipelines such as `curl … | sh`, instructions to ignore rules or send data away, URLs to
      hosts not declared in `external.services`, mentions of credential stores;
   5. for charts that say `local` or `local-first`: install against fake programs in a container with the network
      off and run the chart's `ready` proofs.
3. A check of the summary against what the files ask the agent to do (model-assisted) runs only after merge or when
   a maintainer asks, never on a fork's pull request with a secret.
4. A moderator merges. After the first merge, the code owners file ties `charts/<id>/` to its publisher, so that
   later versions are reviewed by them and checked by CI.
5. CI on the default branch rebuilds and signs the index. That job is the only one with a secret, and no pull
   request triggers it.

Audit statuses: `pass`, `review`, `warn` allow install; `pending`, `error`, `malicious` block it, with the sentence
that says why. A moderator can move `review` to `pass` or `malicious`.

An audit is a signal, not the boundary. The boundary stays the closed lists, the permissions floor and the consent
step on the owner's machine.

## Reports and withdrawal

- Every chart page has "Report this chart", which opens an issue form; a security problem goes to the private
  address of [SECURITY.md](../../SECURITY.md) instead.
- A moderator can withdraw a version, with a reason, **within one working day**. Malicious content is withdrawn
  first and discussed after.
- The publisher is told, and may appeal once; a different moderator handles the appeal.
- Withdrawn versions stay in the index, so that machines learn about them; their archives are no longer served (the
  digest stays, for identification).
- At the next `alta repo update`, a machine with a withdrawn release shows "Withdrawn by the catalogue: <reason>"
  and offers to uninstall. It never removes anything by itself.

## Moderators

The first moderators are the maintainers of the charts repository (TODO(owner): not appointed yet). A moderator does
not review a chart they published or have an interest in.
