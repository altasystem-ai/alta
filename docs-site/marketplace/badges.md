---
title: "Badges"
type: concept
description: "Official, verified, community, withdrawn: what each badge of a chart promises, what backs it, and why none of them ever says safe."
---

# Badges

A badge says who stands behind a chart and who checked it. There are few of them, each backed by something anyone can check, and none says "safe": whatever the badge, a chart only names actions Alta OS already knows, and nothing changes on a machine before its owner's yes.

> **Alpha.** The marketplace is in alpha: repositories, the index format and the review process can still change.

<svg class="alta-diagram" viewBox="0 0 480 452" role="img" aria-labelledby="st-title-en">
  <title id="st-title-en">From publisher to badge: a git repository, a pinned commit, a digest, the index with its review, the badge, then the owner's yes.</title>
  <defs><marker id="st-arrow-en" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="arrow" d="M0 0L10 5L0 10z"/></marker></defs>
  <rect class="box" x="20" y="8" width="440" height="60" rx="10"/>
  <text x="40" y="34">1. A git repository</text><text class="dim" x="40" y="54">the publisher's, over https</text>
  <path class="line" d="M240 68V82" marker-end="url(#st-arrow-en)"/>
  <rect class="box" x="20" y="86" width="440" height="60" rx="10"/>
  <text x="40" y="112">2. A pinned commit</text><text class="dim" x="40" y="132">the full commit id, never a branch name alone</text>
  <path class="line" d="M240 146V160" marker-end="url(#st-arrow-en)"/>
  <rect class="box" x="20" y="164" width="440" height="60" rx="10"/>
  <text x="40" y="190">3. A digest</text><text class="dim" x="40" y="210">the sha256 of the files, checked again on your machine</text>
  <path class="line" d="M240 224V238" marker-end="url(#st-arrow-en)"/>
  <rect class="box" x="20" y="242" width="440" height="60" rx="10"/>
  <text x="40" y="268">4. The index</text><text class="dim" x="40" y="288">every version, its digest and its review status</text>
  <path class="line" d="M240 302V316" marker-end="url(#st-arrow-en)"/>
  <rect class="box" x="20" y="320" width="440" height="60" rx="10"/>
  <text x="40" y="346">5. The badge</text><text class="dim" x="40" y="366">official, verified or community</text>
  <path class="line" d="M240 380V394" marker-end="url(#st-arrow-en)"/>
  <rect class="box player" x="20" y="398" width="440" height="50" rx="10"/>
  <text x="40" y="428">6. The owner's yes, on the plan</text>
</svg>

## The badges

| Badge | Means | Backed by |
|---|---|---|
| **Official** | written and maintained by Alta System | an official repository, whose index Alta signs |
| **Verified** | the publisher's identity was checked, and a maintainer reviewed this version | the publisher's tier `verified` in the index, and a review of this version |
| **Community** | passed the automated checks; nobody at Alta read it | a pinned commit, its digest, and the review status |
| **Withdrawn** | taken down by the repository, with a reason | the `withdrawn` field of the version: it cannot be pulled |
| **Deprecated** | replaced by another chart, or no longer kept | the `deprecated` and `replacedBy` fields |

Every badge comes from an index your machine checked with the repository's key: a badge is as good as the repository you chose to add. Separately, the install plan shows a risk level (low, medium, high) with its reasons, computed from what the chart asks for, never declared by anyone.

The tier is the publisher's, not the chart's: a publisher earns `verified` once, and every chart they publish shows it. `alta search --tier verified` lists only theirs, and `alta search --json` gives the tier of each result.

## A community chart never says otherwise

A chart from any repository other than Alta's is `"origin": "community"`, and it can never claim more: `alta lint` refuses a community chart that says it is verified. Only the index of a repository says who checked what.

## Exactly this version

A badge belongs to one version. Each version names its source (an https address and the full 40-character commit) and the digest of its files. A branch or a tag alone is never enough, because it can move. `alta pull` recomputes the digest of what it downloads and refuses a single different byte: what you install is what was reviewed. A new version is a new digest and a new review.

## What a badge does not change

Whatever its badge, a chart:

- names actions from a closed list that ships with Alta OS, and never brings code that runs;
- shows its plan, every change and how it is undone, before anything happens;
- says what it needs online, and asks again when a new version asks for more.

<NextSteps :items="[
  { title: 'How charts are reviewed', text: 'The checks behind each badge.', link: '/marketplace/review', kind: 'concept' },
  { title: 'Trust', text: 'Why a chart from a stranger is safe to read and to install.', link: '/charts/concepts/trust', kind: 'concept' },
  { title: 'Report a chart', text: 'When a badge or a chart is wrong.', link: '/marketplace/report', kind: 'guide' },
]" />
