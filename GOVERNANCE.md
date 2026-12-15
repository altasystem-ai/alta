# Governance

How decisions are made in this project, who makes them, and how that can change. This is a young project with one
company behind it; the rules below say so plainly and leave room to grow.

## Roles

| Role | Who | What they do |
|---|---|---|
| **Owner** | Alta System, the company that started the project | holds the names and the copyright of its own code, appoints the first maintainers, breaks ties, decides licence and trademark questions, runs the store |
| **Maintainers** | listed in [MAINTAINERS.md](MAINTAINERS.md), per area | review and merge pull requests in their area, triage issues, run releases, shepherd RFCs |
| **Contributors** | anyone who opens an issue, a pull request or an RFC | propose changes under [CONTRIBUTING.md](CONTRIBUTING.md) |
| **Publishers** | authors of charts listed on the store or in another charts repository | own their charts; can update them, withdraw them, and appeal a moderation decision |
| **Moderators** | maintainers of the community registry, the charts repository behind the store | review submitted charts, set an audit status, withdraw a chart, handle reports (see [docs/oss/MARKETPLACE-MODERATION.md](docs/oss/MARKETPLACE-MODERATION.md)) |

## How decisions are made

- **Lazy consensus** for most things: a maintainer proposes (a pull request, an issue), and if no maintainer objects
  within a reasonable time (a few days for code, two weeks for a format change), it goes ahead.
- An objection must say what would make it go away. Maintainers try to reach agreement in the open, on the issue or
  pull request.
- If they cannot agree, **the owner decides for now**, and writes the reason down where the discussion happened.
  This tie-break is meant to move to a small steering group once there are maintainers from outside the owner; that
  change itself goes through this document.
- Security fixes may be merged without the usual waiting time, and discussed after disclosure.

## How a format changes

The formats (`alta.chart`, `alta.game`, `alta.universe`, the index, ...) are the contract between authors and every
program that reads them, so they change more slowly than code.

1. **Issue**: what cannot be said today, with a real example.
2. **RFC**: a pull request adding `rfcs/0000-short-title.md` from the [template](rfcs/0000-template.md); a maintainer
   gives it its number ([`rfcs/README.md`](rfcs/README.md)). It says the problem, the change, what it does to existing
   files, the rules `alta lint` will check, and what was not chosen.
3. **Comment period**: at least two weeks from the moment a maintainer marks it ready for comment.
4. **Before merge**: a reference implementation in `core/` and the SDK, conformance examples under `examples/` (and
   wanted-but-refused forms where useful), the format page in `docs/standards/` updated, and the versioning rule of
   [docs/oss/SPEC-VERSIONING.md](docs/oss/SPEC-VERSIONING.md) respected (a new field is additive in a minor; anything
   that can break a reader waits for the next major of that format).
5. **Decision**: by lazy consensus of the maintainers of the format; the owner breaks ties for now.

Closed lists (executors, check types, routes, actions) grow only in code, through this process or a normal pull
request with the format change. Never by a downloaded file.

## Becoming a maintainer

- Anyone with a sustained record of good contributions in an area (reviews count as much as code) can be nominated
  by a maintainer, or can ask.
- The maintainers of the area discuss it; with no objection after a week, the owner adds them to
  [MAINTAINERS.md](MAINTAINERS.md) and to the code owners of the area.
- Maintainers who have been inactive for six months are asked whether they want to stay; they can step down at any
  time and are listed as emeritus.
- A maintainer can be removed for a breach of the [Code of Conduct](CODE_OF_CONDUCT.md) or a repeated abuse of merge
  rights, by the owner after hearing them.

## Proposal: pull requests opened by a customer's system

Not built; recorded on 2026-12-06 for discussion. When an installed Alta system detects a problem with a chart (a
proof that keeps failing after a repair, a value the chart cannot express, a service host that changed), it could
prepare a fix as a pull request in the standard format, for example through an `alta report --pr` command:

- the change is a normal contribution: a chart or format change that passes `alta lint`, with the failing proof's
  result as the reproduction, and the same review as any other pull request (CI, code owners, no merge by a bot);
- nothing leaves the machine before its owner reads the exact diff and the text of the pull request and agrees, as
  for any executor (a plan card); no secret, path of the home folder, prompt or log line is included;
- it is opened under the owner's own account on the code host (their sign-in), never under an Alta account, and
  is covered by their signature of the [CLA](CLA.md);
- the open pull request cap per author applies, so a broken system cannot flood a repository.

## Changing this document

Through a pull request, with two weeks of comment and the owner's approval.
