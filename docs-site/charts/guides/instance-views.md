---
title: Give the page of your agent its own tabs
type: guide
description: "Declare in your chart the tabs the page of its instance shows: each tab lists sections drawn from what your agent writes, its flows, what waits for the owner and its values."
---

# Give the page of your agent its own tabs

Each agent installed in a space has a page: what waits from it, its flows, what it wrote, its threads, its settings. That page is the same for every chart. Your chart can add **tabs** beside it, to group the work of its agents the way you think of it: the content, the search, the ads of a marketing agent.

A tab is data in your `chart.json`, under `extensions["alta.os"]`. It holds titles and ids, nothing else: no text of its own, no address, no script. The page draws each section from what the machine already serves.

## 1. Know what the sections can name

A tab is a list of sections. Each section is one of four kinds, and lists ids your chart declares:

| Kind | Lists | Shows |
|---|---|---|
| `documents` | `kinds`: kinds of `knowledge.writes` | the documents your agent wrote in the space, of these kinds, newest first |
| `flows` | `flows`: ids of `flows` (`flows/<id>`) | each flow, its last run, the runs waiting for a person |
| `decisions` | `flows`: ids of `flows` | what waits for the owner from these flows |
| `values` | `values`: keys of `values` | each value as the release holds it, with a link to change it |

## 2. Declare the tabs

```json [chart.json]
"extensions": {
  "alta.os": {
    "views": [
      {
        "id": "campaigns",
        "title": { "en": "Campaigns", "fr": "Campagnes" },
        "lead": { "en": "The campaign plans of the space and the flow that writes them.", "fr": "Les plans de campagne de l'espace et le flow qui les écrit." },
        "sections": [
          { "kind": "documents", "title": { "en": "Campaign plans", "fr": "Plans de campagne" }, "kinds": ["campaign-plan"] },
          { "kind": "decisions", "title": { "en": "To decide", "fr": "À décider" }, "flows": ["campaign"] },
          { "kind": "flows", "title": { "en": "Work", "fr": "Travail" }, "flows": ["campaign"] }
        ]
      }
    ]
  }
}
```

- 1 to 6 tabs, each with 1 to 6 sections, each section with 1 to 12 ids.
- `id` is a lower-case word: the page of the tab is `#spaces/<space>/agents/<chart>/<id>`.
- Every title and lead is in English and in French. A tab's title holds 32 characters at most, a section's 60, a lead 240.

The whole example: `examples/space/marketing/chart.json`.

## 3. Check it

```sh
alta lint ./my-chart
```

A kind, a flow or a value your chart does not declare is an error (`os.kind`, `os.flow`, `os.value`), and so is an unknown kind of section (`os.section`). A chart whose tabs break a rule installs, but its page shows its common tab only.

## Next

- The specification: [alta-os-extension-0.1](/reference/advanced/specs/alta-os-extension-0.1).
- What your agent writes in a space: [Share what a space knows](/charts/guides/space-knowledge).
- The flows of your chart: [Ship flows and triggers](/charts/guides/ship-flows).
