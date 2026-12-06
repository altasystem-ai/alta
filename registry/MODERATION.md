# Moderation

The rules of this repository: who may list what, what the badges mean, how a chart is reported, withdrawn and
appealed. How a moderator applies them is in [REVIEWING.md](REVIEWING.md).

## Who decides

**Moderators** merge pull requests, record review decisions in `moderation.json`, withdraw charts, and verify
publishers. They are listed in `CODEOWNERS` (the `/publishers/` line) and in the repository variable
`CHARTS_MODERATORS`. A moderator never reviews, withdraws or verifies a chart or publisher they belong to or have an
interest in; another moderator does. A decision is taken by one moderator; an appeal by a different one.

**Publishers** list and update their own charts and their own publisher file, by pull request. Nothing else.

## Ids

- A chart id is lower case letters, digits and dashes, 2 to 41 characters, first come, first served, recorded with
  its publisher. A publisher id follows the same pattern (2 to 39 characters).
- Reserved: ids starting with `alta-`, `core-`, `openclaw-`, `claude-`, `official-`, and the names `alta`,
  `alta-system`, `altasystem`, `openclaw`, `anthropic`, `claude`, `official`, `moderators`, `tests`, `docs`, `index`.
- An id stays reserved after its chart is withdrawn, so that nobody takes it over to reach the machines that
  installed it.
- A moderator may refuse an id that misleads (a well-known product's name for a chart that is not theirs) or
  reassign one after a trademark claim that holds; both are written in the pull request or the issue.

## Badges

Few, each backed by data that anyone can check. Never the word "safe".

| Badge | Means | Backed by |
|---|---|---|
| Community | passed the automated checks; nobody at Alta read it | pinned commit and digest, audit status |
| Verified | the publisher's identity was checked, and a moderator read this version | publisher `tier: "verified"`, and a signed review on the version |
| Withdrawn | taken down by a moderator, with a reason | `withdrawn` in the index |
| Deprecated | replaced, or no longer kept | `deprecated`, `replacedBy` |

There is no Official badge here: Alta's own charts are listed by Alta's own repository, signed with Alta's key.

### Verified publishers

A publisher asks in an issue. A moderator checks, and writes in the issue what was checked (never the documents
themselves):

1. the publisher's account on the code host is at least 90 days old and has the charts' source repositories;
2. their website (`url`) names that account, or holds a file the moderator asked for;
3. for an organisation: the domain of `url` is theirs (a DNS TXT record or a file at a path the moderator chose).

Then the moderator sets `"tier": "verified"` in the publisher file. Each version of a verified publisher still needs
a moderator's reading before it carries the Verified badge (`audit.by` names the moderator; the signed review comes
with a later version of Alta's tools). A verified publisher who breaks these rules goes back to `community`.

## Audit statuses

| Status | Installable | Set by |
|---|---|---|
| `pass` | yes | the automated checks (nothing found) or a moderator |
| `warn` | yes, shown with a note | the automated checks (soft findings) or a moderator |
| `review` | yes, shown with a note | a moderator who read it and keeps a reservation |
| `pending` | no | the automated checks, while a finding waits for a moderator |
| `error` | no | the automated checks, when the files cannot be audited |
| `malicious` | no | a moderator |

A moderator's decision in `moderation.json` always wins over the automated status.

## What is not allowed

A chart is refused or withdrawn when it:

- does something harmful or hidden: instructions to ignore the owner or the rules, to read credential stores, to send
  data or secrets to anyone, hidden or invisible text, downloads piped into a shell;
- talks to online services it does not declare, or claims a `locality` that is not true;
- holds personal data, a secret, or someone else's content without the right to share it;
- impersonates a person, a company or another chart, or uses a name or mark it has no right to;
- asks for more than it needs to do what its summary says;
- is paid (paid charts are not open in this repository).

## Reports and withdrawal

1. Anyone reports with the "Report a chart" issue form, or privately through the Security tab.
2. A moderator reads every report **within one working day**.
3. Harmful content is **withdrawn first and discussed after**. A withdrawal names the versions and gives a reason in
   English and French.
4. Withdrawn versions stay in the index, with their digest, so that machines learn about them. Their archives are no
   longer served.
5. A machine that installed a withdrawn version shows "Withdrawn by the catalogue: <reason>" at its next
   `alta repo update` and offers to uninstall. This repository never removes anything from anyone's machine.
6. The publisher is told in the issue (privately for a security report), with the reason.

## Appeals

A publisher may appeal a refusal or a withdrawal **once**, in the issue or by a new issue that links it, within 30
days. A different moderator reads the chart again and decides; the decision and its reason are written in the issue.
A withdrawal for harmful content stays in place while the appeal is read.

## The index key

The index is signed on the main branch with an Ed25519 key kept in the `index-signing` environment, usable from
`main` only. Its public half is the file `index-key.pub` at the root of this repository (32 bytes in base64, as
`node tools/sign-index.mjs --print-public --key-file <private key>` prints it), for `alta repo add --key`.

- Rotation: a new key is created by the repository's owner, its public half published next to the old one for 30
  days, then the old one is removed from the environment.
- A leaked key: the owner removes it from the environment at once, publishes the new public key, and says in a pinned
  issue from which date indexes signed with the old key must not be trusted.

## Changes to these rules

By pull request from a moderator, open for comments at least 7 days, merged by a different moderator. Publishers are
told in a pinned issue.
