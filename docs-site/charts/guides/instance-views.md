---
title: Give the page of an agent its own tabs
type: guide
description: "Declare the tabs the page of a chart's instance shows in Alta OS: sections drawn from what its agents write, its flows, what waits for the owner and its answers."
---

# Give the page of an agent its own tabs

By the end of this page, your chart declares tabs of its own for the page its instance has in Alta OS, and `alta lint` checks them.

Each agent installed in a space has a page: what waits from it, its flows, what it wrote, its threads, its settings. That page is the same for every chart. Your chart can add **tabs** beside it, to group the work of its agents the way you think of it: the content, the search, the ads of a marketing agent.

<Prereqs time="10 minutes">

- The `alta` command: [Install the CLI](/start/install).
- A chart that declares what the tabs name: kinds of documents ([Share what a space knows](/charts/guides/space-knowledge)), flows ([Ship flows and triggers](/charts/guides/ship-flows)) or questions.
- To see the tabs: a Mac with Alta OS and the chart installed in a space ([Install a chart on a Mac](/start/first-install)). Writing and checking them needs none.

</Prereqs>

<Steps>

<Step title="Declare the tabs" id="declare">

A tab is data in your `chart.json`, under `extensions["alta.os"]`. It holds titles and ids, nothing else: no text of its own, no address, no script. The page draws each section from what the machine already serves.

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

</Step>

<Step title="Choose what each section shows" id="sections">

A tab is a list of sections. Each section is one of four kinds, and lists ids your chart declares:

| Kind | Lists | Shows |
|---|---|---|
| `documents` | `kinds`: kinds of `knowledge.writes` | the documents your agent wrote in the space, of these kinds, newest first |
| `flows` | `flows`: ids of `flows` (`flows/<id>`) | each flow, its last run, the runs waiting for a person |
| `decisions` | `flows`: ids of `flows` | what waits for the owner from these flows |
| `values` | `values`: ids of `questions` | each answer as the release holds it, with a link to change it |

</Step>

<Step title="Check it" id="check">

```sh [Terminal]
alta lint my-chart
```

The chart's line starts with `ok` and the last line counts `0 errors`. Otherwise the error names the field and one of these rules:

| Rule | What is wrong |
|---|---|
| <ErrorRef id="os.kind" />, <ErrorRef id="os.flow" />, <ErrorRef id="os.value" /> | a section names a kind of document, a flow or a value the chart does not declare |
| <ErrorRef id="os.section" /> | a section is not one of the four kinds, or its list is empty, too long or names an id twice |
| <ErrorRef id="os.text" /> | a title or a lead is too long, or lacks a language |
| <ErrorRef id="os.view" /> | a tab holds an unknown field, an id used twice, or not 1 to 6 sections |
| <ErrorRef id="os.extension" /> | `extensions["alta.os"]` holds a key other than `views`, or not 1 to 6 tabs |

A chart whose tabs break a rule is not installed: `alta install` stops and prints the same error.

</Step>

<Step title="See the tabs" id="see">

Install the chart in a space and open the page of its instance in Alta OS. The tab bar shows the common tab first, **Overview**, then one tab per entry of `views`, in order.

</Step>

</Steps>

The whole example is the chart [`examples/space/marketing`](https://github.com/altasystem-ai/alta/tree/main/examples/space/marketing) of the repository.

<NextSteps :items="[
  { title: 'Share what a space knows', text: 'The documents an agent writes in a space.', link: '/charts/guides/space-knowledge', kind: 'guide' },
  { title: 'Ship flows and triggers', text: 'The flows a tab lists.', link: '/charts/guides/ship-flows', kind: 'guide' },
  { title: 'alta-os-extension-0.1', text: 'The specification of the tabs.', link: '/reference/advanced/specs/alta-os-extension-0.1', kind: 'reference' },
]" />
