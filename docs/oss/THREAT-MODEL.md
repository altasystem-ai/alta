# Threat model

Who may attack an Alta OS machine or catalogue, how, what stops it today, what does not, and what is planned. The
boundaries and assets are in [SECURITY-MODEL.md](SECURITY-MODEL.md). "Today" means the code of this repository;
"planned" means designed, not built.

## Actors

| Actor | Wants | Can |
|---|---|---|
| Malicious publisher | run code or steal data on installers' machines | write any chart, publish it under a new id |
| Compromised publisher account | the same, with an established name | push a new version of a trusted chart |
| Compromised index host | the same, at scale | serve any index file, swap archives |
| Malicious pull request author | get code into this repository or steal CI secrets | open pull requests from a fork, edit tests and fakes |
| Prompt injection through agent text | make an installed agent act against its owner | write `SOUL.md`, `AGENTS.md`, skills, automation messages, or content the agent reads later (mail, web pages) |
| A local web page | drive the local server from the owner's browser | send requests to `127.0.0.1`, try DNS rebinding |
| Another local user or process | read secrets or the save | read files and process arguments |

## Threats

### T1. A chart runs a program it should not

- **Stops it today**: nothing in a chart is run as code; actions come from a closed list of executors written in
  code; a community chart cannot allow-list a program (`chart.exec-alta`) nor allow a floor tool
  (`chart.tools-floor`); declared capabilities must equal the executors' (`chart.capabilities`); every run needs the
  owner's yes and the server capability.
- **Does not**: an agent with a broad tool set (allowed by the owner on a first-party chart) can still run what its
  tools allow; that is OpenClaw's policy.
- **Planned**: computed risk level shown on the consent step.

### T2. A chart asks for more in an update

- **Stops it today**: widening detection; a widening needs the consent screen again and is never applied by a repair
  or a background update; repairs run alone only under a grant scoped to the chart, the repair and the digest of
  its declaration.
- **Planned**: anti-downgrade (an older version replaces a newer one only on an explicit rollback); pinning a
  release.

### T3. A swapped chart (compromised account, index host, or network)

- **Stops it today**: a community chart pins `source` to a full commit and the tree digest; the catalog has a
  digest per chart; a remote catalog is signed.
- **Does not**: a compromised publisher account can publish a new, correctly pinned version.
- **Planned**: publisher attestations signed with the publisher's key and checked by `alta verify`; signed index;
  revoked keys listed in the index; a new version is a widening if it asks for more (T2).

### T4. Prompt injection through the chart's text files

- **Stops it today**: floors limit what the agent is allowed to do whatever its text says; the consent step shows
  the permissions, not the prose.
- **Does not**: the text can steer the agent within those permissions, including towards hosts the chart did not
  declare. This is the largest remaining surface.
- **Planned**: catalogue audit of the text files (hidden Unicode, encoded blobs, shell pipelines, "ignore your
  rules" patterns, undeclared hosts, mentions of credential stores, summary vs content mismatch), with a status
  that blocks install while pending or failed. An audit is a signal, not a boundary.

### T5. Data leaves the machine without the owner knowing

- **Stops it today**: secrets never go to Alta's cloud, never in a URL, log, save or argument list.
- **Does not**: a chart's agent may send data to a model provider or any host its tools reach; nothing enforces
  egress on a Mac.
- **Planned**: `locality` and `external` (what services, what data kinds), with a floor computed from the closed
  lists ([RFC 0001](../../rfcs/0001-locality-and-external-services.md)); a network-off install test in the catalogue
  for charts that say they are local; on hosted machines, an egress allow-list made of the declared hosts.

### T6. A web page drives the local server

- **Stops it today**: `127.0.0.1` only; a random token on every API call; exact `Host` (DNS rebinding) and `Origin`
  checks; JSON bodies only; no CORS; a strict Content-Security-Policy with `frame-ancestors 'self'` (a page of the server may be framed only by
  another page of the same server: Alta OS's page shows each app's page in a frame, rfcs/0017).
- **Does not**: the first link the server opens carries the token in its query string, so it can land in the
  browser's history on that machine.
- **Planned**: move the token out of the opening URL (a one-time code exchanged for a cookie or header).

### T7. Secrets leak locally

- **Stops it today**: typed secrets are buffers used once, passed on stdin or to the tool's own store, scrubbed from
  logs and results, zeroed after the run; the save file is mode 0600; proofs never read a secret.
- **Does not**: a process running as the owner can read what the owner can.

### T8. A pull request weakens the repository

- **Stops it today**: tests run against fakes in a sandbox that refuses real programs and the real home.
- **Planned**: CI with read-only tokens and no secrets on pull requests; no pull request code under
  `pull_request_target`; third-party actions pinned to a commit; a second maintainer for security-sensitive paths
  (executors, sign-ins, server HTTP and secrets, engine installer and hooks, CI files, the lock file, the fakes);
  CLA; workflow linting; dependency review.

### T9. A malicious chart reaches the catalogue

- **Planned**: lint in strict mode, digest recomputation from the pinned commit, a file-type gate (text, allowed
  images, JSON only; no executable bit, archive or binary), text heuristics, a network-off install test, human
  moderation for the "Verified" badge, withdrawal within one working day, and machines told at the next
  `alta repo update` (never uninstalled remotely). See [MARKETPLACE-MODERATION.md](MARKETPLACE-MODERATION.md).

## STRIDE: installing a third-party chart

| Threat | Example | Today | Planned |
|---|---|---|---|
| **S**poofing | a chart claims to be from a known publisher, or uses a confusable id | publisher is free text; ids are first come, first served | publisher keys in the index, signed publish attestations, reserved id prefixes, "Verified" only after a human check |
| **T**ampering | the archive or the index is changed in transit or at the host | pinned commit and tree digest; signed remote catalog | signed index, attestations checked by `alta verify` |
| **R**epudiation | a publisher denies publishing a malicious version | git history of the source | signed publish attestation per version; withdrawn versions stay listed |
| **I**nformation disclosure | the agent sends files or messages to an undeclared host | secrets kept out of logs, URLs and the cloud; consent step shows permissions | `external.data` on the consent step; locality floor; network-off test; hosted egress allow-list |
| **D**enial of service | a chart fills the disk or loops a model call | `resources` declared; alive proofs may not use the network | resource limits from the declaration on hosted machines |
| **E**levation of privilege | a chart gets an exec allow-list, a floor tool, or a capability it did not show | closed lists, floors, capabilities equal executors, consent, widening | computed risk level; audit status blocks install |

## Out of scope

OpenClaw's own enforcement, the model providers, a machine already compromised, and physical access. See
[SECURITY.md](../../SECURITY.md#scope).
