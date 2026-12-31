---
title: "alta search"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta search: the charts of this machine's folders and of the repositories added, from their cached indexes; reads nothing from the network."
---


# `alta search`

The charts of this machine's folders and of the repositories added, from their cached indexes; reads nothing from the network.

<p class="alta-lang-note">Les descriptions et les sorties sont en anglais, comme la CLI.</p>

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta search [<words>] [--locality local|local-first|cloud] [--kind <kind>] [--tier official|verified|community] [--free] [--fits] [--repo <name>] [--json]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Nom | | Description |
|---|---|---|
| `words` | *facultatif* | Words found in the id, the title, the summary or the keywords. |

</div>

## Options {#options}

<div class="alta-params">

| Nom | Type | Défaut | Description |
|---|---|---|---|
| `--locality` | *string* |  | local: works with the network off (also a chart that can be local, shown as "local possible"); local-first; cloud. A chart that does not say is never listed by this filter. |
| `--kind` | *string* |  | One kind of chart (agent, team, module, package, skill, content…). |
| `--tier` | *string* |  | official, verified or community: the publisher's. |
| `--free` | *flag* |  | Free charts only. |
| `--fits` | *flag* |  | Charts that support this machine only. |
| `--repo` | *string* |  | One repository only (a name of alta repo list). |
| `--json` | *flag* |  | Print the result (alta.search/1) as JSON. |

</div>

## Codes de sortie {#exit-codes}

<div class="alta-params is-compact">

| Nom | Description |
|---|---|
| `0` | ok |
| `1` | problèmes trouvés |
| `2` | mauvais usage |
| `3` | pas dans cette version |

</div>

</div>
<div class="alta-api-code">

## Exemples {#examples}

<ToolTabs>
<template #cli>

<p class="alta-api-caption">Find a chart</p>

```sh [Terminal]
alta search brief
```

```text [Sortie]
CHART                    VERSION    KIND        LOCALITY        REPO           SUMMARY
briefing                 0.8.21     module      cloud           modules        A brief written by the main agent, morning and evening: a page on the tablet, and the same brief read aloud when it is wanted.
people-digest            0.3.5      module      cloud           modules        A daily private digest of close ones: WhatsApp history, and what they post on Facebook, Instagram and X, read in the browser, for the morning brief.
```

<p class="alta-api-caption">Charts that run with the network off</p>

```sh [Terminal]
alta search --locality local
```

```text [Sortie]
CHART                    VERSION    KIND        LOCALITY        REPO           SUMMARY
cto                      0.3.1      agent       local           modules        The technical lead of a space: keeps the picture of its software projects and the decisions that cross them, answers the lead, and writes the requests each project's development team works on.
external-drive-ingest    0.2.9      module      local           modules        Import photos, video and audio from mounted external drives into the owner's library.
flows-inngest            0.5.5      module      local           modules        Runs the flows of this machine on Inngest, hosted here: a run survives a restart, waits days for a person, and shows each step in a dashboard.
local-transcription      0.2.0      module      local           modules        Voice notes and videos turned into text on this machine (whisper, local): nothing said leaves it.
local-tts                0.2.8      package     local           modules        Turn a long text into one audio file (Opus, MP3 or WAV) with a local OpenAI-compatible TTS server.
local-voice              0.1.18     module      local           modules        A voice made and spoken on this Mac (Qwen3-TTS): one of its own, one described in words, or the owner's.
memory-upkeep            0.1.3      module      local           modules        The background service that sorts and links what the memory holds, with a model on this machine (5.2 GB) when the memory works locally.
owner-voice              0.1.0      module      local           modules        Knows the owner's voice on this machine and says, in a recording, which passages are theirs. Nothing said leaves it.
rhythms                  0.1.6      module      local           modules        Maintenance checkpoints on a fixed calendar: Planning, Check-in, Scorecard, Cleanup, quarterly and charter reviews, proposed to the owner.
team-lead                0.3.2      agent       local           modules        The lead agent of a workspace: it holds the profile of the workspace with the owner, hands work to the other agents of the workspace, and writes the weekly report.
video-editor             0.1.6      agent       local           modules        A video editor member of a workspace: indexes the team's rushes, edits short 9:16 videos from them or in motion design from the chart's templates, and hands each video the owner keeps to the agent that asked.
alta-os                  0.13.3     system      local           engine         The base of Alta: the Mac's base programs, the machine, the mind, the tools, the memory, the agents, the map and the modules, each a part to plan, apply and check.
notion                   0.0.1      module      local           announced      The agents read and write the owner's Notion pages and databases.
```

</template>
<template #json>

<p class="alta-api-caption">For a script</p>

```sh [Terminal]
alta search --kind agent --json
```

```json [Sortie]
{
  "schema": "alta.search/1",
  "charts": [
    {
      "repo": "modules",
      "chart": "cto",
      "version": "0.3.1",
      "kind": "agent",
      "summary": "The technical lead of a space: keeps the picture of its software projects and the decisions that cross them, answers the lead, and writes the requests each project's development team works on.",
      "title": "CTO",
      "locality": "local",
      "tier": "official",
      "installable": true,
      "installableVersion": "0.3.1"
    },
    {
      "repo": "modules",
      "chart": "data-broker-opt-out",
      "version": "0.1.0",
      "kind": "agent",
      "summary": "Gets a person's details off the sites that show and sell them: finds where they are, sends each removal request by form or by email, confirms it, and follows the answers.",
      "title": "Data removal",
      "locality": "cloud",
      "tier": "official",
      "installable": true,
      "installableVersion": "0.1.0"
    },
    {
      "repo": "modules",
      "chart": "doctor",
      "version": "0.1.3",
      "kind": "agent",
      "summary": "An adviser in Chinese medicine, qigong, Ayurveda, acupuncture and herbs.",
      "title": "Doctor",
      "locality": "local-first",
      "tier": "official",
      "installable": true,
      "installableVersion": "0.1.3"
    },
    {
      "repo": "modules",
      "chart": "ideation",
      "version": "0.1.2",
      "kind": "agent",
      "summary": "Send it a video with an idea: it listens and answers aloud, like a podcast partner who amplifies and challenges, then helps refine.",
      "title": "Ideation",
      "locality": "cloud",
      "tier": "official",
      "installable": true,
      "installableVersion": "0.1.2"
    },
    {
      "repo": "modules",
      "chart": "paperwork",
      "version": "0.2.0",
      "kind": "agent",
      "summary": "Finds the invoices missing in the accounts: lists them in Xolo, looks in the mailboxes and on the suppliers' sites, and files the PDFs in a folder.",
      "title": "Paperwork",
      "locality": "cloud",
      "tier": "official",
      "installable": true,
      "installableVersion": "0.2.0"
    },
    {
      "repo": "modules",
      "chart": "sales",
      "version": "0.2.2",
      "kind": "agent",
      "summary": "A sales member of a workspace: finds companies that fit the offer, reads their public site for a reason to write and the right person, writes short personal emails and their follow-ups, sends them from the company's own mailbox, and sorts the replies into what needs the owner.",
      "title": "Sales",
      "locality": "local-first",
      "tier": "official",
      "installable": true,
      "installableVersion": "0.2.2"
    },
    {
      "repo": "modules",
      "chart": "social-media",
      "version": "0.1.8",
      "kind": "agent",
      "summary": "A social media member of a workspace: publishes the videos the owner keeps on the company's accounts, from the Android phones that hold them, reads their figures and their hooks, watches the niche each morning and asks the video editor for the ideas the owner keeps.",
      "title": "Social media",
      "locality": "local-first",
      "tier": "official",
      "installable": true,
      "installableVersion": "0.1.8"
    },
    {
      "repo": "modules",
      "chart": "spirit-guide",
      "version": "0.1.10",
      "kind": "agent",
      "summary": "A guide to talk with about meditation, yoga, qigong and Joe Dispenza's work, which helps keep a daily practice and follows the cycles of the moon.",
      "title": "Spirit guide",
      "locality": "local-first",
      "tier": "official",
      "installable": true,
      "installableVersion": "0.1.10"
    },
    {
      "repo": "modules",
      "chart": "team-lead",
      "version": "0.3.2",
      "kind": "agent",
      "summary": "The lead agent of a workspace: it holds the profile of the workspace with the owner, hands work to the other agents of the workspace, and writes the weekly report.",
      "title": "Lead of a workspace",
      "locality": "local",
      "tier": "official",
      "installable": true,
      "installableVersion": "0.3.2"
    },
    {
      "repo": "modules",
      "chart": "video-editor",
      "version": "0.1.6",
      "kind": "agent",
      "summary": "A video editor member of a workspace: indexes the team's rushes, edits short 9:16 videos from them or in motion design from the chart's templates, and hands each video the owner keeps to the agent that asked.",
      "title": "Video editing",
      "locality": "local",
      "tier": "official",
      "installable": true,
      "installableVersion": "0.1.6"
    }
  ]
}
```

</template>
</ToolTabs>

</div>
</div>

## Voir aussi

- [Trouver et installer un chart](/fr/marketplace/find-and-install)
- [alta pull](/fr/reference/cli/pull)
- [alta repo](/fr/reference/cli/repo)
