---
title: "The extension `alta.os` of a chart, 0.1: `extensions[\"alta.os\"]`"
type: "reference"
---

# The extension `alta.os` of a chart, 0.1: `extensions["alta.os"]`

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-os-extension-0.1.md"><code>docs/standards/alta-os-extension-0.1.md</code></a> · <code>npm run docs:gen</code></p>

Code: [`core/os/extension.ts`](/reference/advanced/core-api/os-extension) (the fields, the validator, `osViewsOf`), `packages/sdk/src/os-extension-schema.ts` (its
JSON Schema, `schemas/alta.os-extension.schema.json`, a schema of its own: alta.chart's schema names no app),
[`server/lib/releases.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/releases.mjs) (`catalog`: the `views` of GET /api/charts), `packages/ui-core/src/flows/spaces-views.ts`
(what each section shows, from the routes), `desktop/src/spaces/InstancePage.tsx` (the page). Tests:
[`tests/os-extension.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/os-extension.test.ts), [`tests/ui-spaces-views.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/ui-spaces-views.test.ts), `desktop/tests/pages.test.ts`,
[`tests/e2e/spaces-views.spec.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/e2e/spaces-views.spec.ts).

Status: **alpha**. This format can still change before its 1.0; a change follows the versioning rules of the project and is announced in the changelog.

The page of an instance of a space (`#spaces/<space>/agents/<chart>`) is the same for every chart: what waits from it,
its flows, what it wrote, its threads, its settings. A chart may add **tabs** of its own beside that common tab: the
work of its agents grouped as its author sees it (the content, the search, the ads of a marketing chart). The chart
([alta-chart-0.2](alta-chart-0.2)) knows nothing of the page; its tabs are an **extension**: data under
`extensions["alta.os"]` (alta-chart §3a), checked by the validator Alta OS registers in code. A reader that does not
read `alta.os` ignores it and installs the chart the same way.

The extension never widens what a chart does: its risk level, its locality, its plan cards and its proofs are computed
without it, and nothing in it is run. A tab holds no text but its titles, no address, no script and no query: each
section names ids the chart declares, and the page draws it from what the routes already serve.

## 1. Fields

```
extensions["alta.os"]: {
  $comment?: string
  memory?: { import, follow?, ask?, note?, settle? }          the chart keeps the owner's memory (section 1a)
  views?: [                                    1 to 6, in the order of the tabs; required without `memory`
    { id:       string                         ^[a-z][a-z0-9-]{0,31}$, unique; the last segment of the page's address
      title:    { en, fr }                     the tab's word, 32 characters at most in each language
      lead?:    { en, fr }                     a sentence under the tab, 240 characters at most
      sections: [ Section ]                    1 to 6, in order
    }
  ]
}

Section, one of a closed list of kinds, each with a title { en, fr } (60 characters at most) and one list of ids
(1 to 12, each once):
  { kind: "documents", title, kinds:  [<kind of knowledge.writes>] }
  { kind: "flows",     title, flows:  [<flow id of flows>] }
  { kind: "decisions", title, flows:  [<flow id of flows>] }
  { kind: "values",    title, values: [<key of values>] }
```

| Kind | What the page shows | Read from |
|---|---|---|
| `documents` | the documents of the space this instance wrote, of the kinds listed, newest first, each linked to its address in the tab Knowledge (`#spaces/<space>/knowledge/<document>`) | `GET /api/spaces/<space>/documents?by=<chart>` ([alta-knowledge-0.1](alta-knowledge-0.1) §9): the rows whose `kind` is `<chart>.<kind>` |
| `flows` | each flow listed: its title, its last run and its state, the runs that wait for a person, how many runs; a flow the machine does not list is named by its title, with the value that turns it on (`viewFlows`, section 3) and the way to change it, else it says so | `GET /api/flows` ([alta-flow-0.1](alta-flow-0.1) §12): the flow whose `space` and `chart` are the instance's, by its key `<space>--<flow>` (its id in the space `default`), linked to the Flows page |
| `decisions` | what waits for the owner from the flows listed, each linked to its address in the tab Decisions | the queue ([alta-decisions-0.1](alta-decisions-0.1) §7): the items whose `space` and `chart` are the instance's and whose `ref.flow` is a flow listed |
| `values` | each value listed, as the release holds it, with the way to change it (`#charts/<chart>/change/<value>?space=<space>`) | `GET /api/charts?space=` and `GET /api/charts/history?id=&space=` (the values of the release) |

Each section says in words when it has nothing to show, and when its route refused.

## 1a. The memory a chart keeps

A chart whose flows keep the owner's memory writes the pages [alta-memory-0.2](alta-memory-0.2) describes, and
names here the flows the page Memory starts:

```
memory: {
  import:  <flow id>      reads a folder of sources
  follow?: <flow id>      looks at the sources on its own; its form is where they are chosen
  ask?:    [<flow id>]    1 to 12, each once: put what waits to the owner
  note?:   <flow id>      keeps a sentence the owner adds to a page; its inputs: `page` (the id of the page), `said`
  settle?: <flow id>      applies what the owner decides of a line of a page; its inputs: `page`, `row`, `decision`
                          (keep, drop, correct), `said` (the sentence of a correction)
}
```

## 2. The validator

`OS_EXTENSION` ([`core/os/extension.ts`](/reference/advanced/core-api/os-extension)) is registered in the protocol's registry of extension validators
(`registerExtension`, [`core/charts/extensions.ts`](/reference/advanced/core-api/charts-extensions)) when the module is imported: by the server ([`server/lib/releases.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/releases.mjs)),
and by the SDK and the CLI (`@altasystem/sdk`). It reads the chart only: its `knowledge.writes`, its `flows`, its
`values`. Every problem's field starts with `extensions["alta.os"].`.

### Rules

| Rule | When |
|---|---|
| `os.extension` | the extension has a key other than `views` and `memory`, has neither, or `views` is not a list of 1 to 6 views |
| `os.memory` | `memory` is not `{ import, follow?, ask?, note?, settle? }`, `import` is missing, or `ask` is not a list of 1 to 12 flows, each once |
| `os.view` | a view is not `{ id, title, lead?, sections }`, its id is malformed or used twice, or it has not 1 to 6 sections |
| `os.text` | a title or a lead is not `{ en, fr }`, a language is empty, or it is too long |
| `os.section` | a section's `kind` is not one of the list, it has a key its kind does not take, or its list is empty, longer than 12, or names an id twice |
| `os.kind` | a section `documents` names a kind the chart does not write (`knowledge.writes`) |
| `os.flow` | a section `flows` or `decisions`, or `memory`, names a flow the chart does not ship (`flows`) |
| `os.value` | a section `values` names a value the chart does not declare (`values`) |

## 3. How the views are served

`GET /api/charts?space=<space>` (runs-routes-checks, "Routes") gives each row `views`: the views of the installed
release's chart (its kept `chart.json`) when the chart is installed in that space, else those of the catalog's,
**once checked** (`osViewsOf`): a chart whose extension breaks a rule has no `views`, and the page shows its common
tab only. A chart without the extension has no `views` either.

With `views`, a row gives `viewFlows`: for each flow a section `flows` or `decisions` lists, `{ title?, value? }`, the
title of its `flow.json` and the value that turns it on (the `when.value` of the `flow.add` part that adds it, when it
is a key of `values`). A flow switched off by its value is not on the machine: the page names it by that title and
links to that value's change, in place of its id.

The page of an instance (`#spaces/<space>/agents/<chart>`) shows a tab bar when the row has `views`: first the common
tab ("Overview" / "Vue d'ensemble"), then one tab per view, in order, each at `#spaces/<space>/agents/<chart>/<view id>`.
An address naming a view the chart does not declare shows the common tab. The page only filters and sorts what the
routes answer; it computes no state of the machine.

## 4. Example

[`examples/space/marketing/chart.json`](https://github.com/altasystem-ai/alta/blob/main/examples/space/marketing/chart.json): a member of a space that writes campaign plans with a flow, and gives the page
one tab of its own.

```json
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

A section `values` names keys of the chart's `values`: `{ "kind": "values", "title": { … }, "values": ["<key>"] }`.
