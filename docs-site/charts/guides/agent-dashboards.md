---
title: An agent that makes a dashboard
type: guide
description: "Let an agent of your chart write a page of figures the owner opens in the window: one HTML file and its manifest, in the agent's working folder."
---

# An agent that makes a dashboard

By the end of this page, an agent of your chart writes a dashboard in its working folder and rewrites it when its figures change. The chart and the dashboard's manifest pass `alta lint`.

A **dashboard** is a page an agent writes to show what it follows: figures, a chart, a table. It is two files in a folder named `dashboards`: the page, one HTML file that needs nothing else, and a small manifest with its title. The owner's server lists the dashboards of a space and shows each one in a closed frame: the page reaches no address, and nothing of the machine reaches the page.

<Prereqs time="15 minutes">

- The `alta` command: [Install the CLI](/start/install).
- An agent chart, here the folder `reporter`: [Package an agent](/charts/guides/agent).
- To see the dashboard in the window: a machine with Alta OS and the chart installed in a space ([Install a chart on a Mac](/start/first-install)). The steps below need none.

</Prereqs>

<Steps>

<Step title="Let the agent write files" id="tools">

An agent makes a dashboard with the tools it already has: it writes two files. In `chart.json`, the agent is allowed to write in its working folder, and nothing more is needed:

```json [reporter/chart.json: the agent]
"permissions": { "tools": { "allow": ["fs.read", "fs.write", "fs.edit"], "deny": ["shell.run", "web.browse", "channel.send"] } }
```

These tools reach no network. If nothing else in the chart does, as in the skeleton of `alta chart new`, write `"locality": "local"`: with `local-first`, `alta lint` answers <ErrorRef id="chart.locality-first" />.

No tool, no step and no field of the chart is specific to dashboards.

</Step>

<Step title="Tell the agent what to write" id="instructions">

In the agent's own instructions (`agents/<id>/AGENTS.md`), say which dashboard it keeps, where, and when it rewrites it:

```md [reporter/agents/reporter/AGENTS.md]
When asked for the orders of the week, or when their figures changed:

1. Read the figures in the files it is given.
2. Write the page `dashboards/orders-week.html` in its working folder: one HTML file that needs nothing else.
3. Write its manifest `dashboards/orders-week.json`.
4. To update the dashboard, write both files again with the new figures and the new date.
```

The name of a dashboard is the name of its two files: a lowercase letter, then lowercase letters, digits or `-`, 40 characters at most. A folder shows 48 dashboards at most.

</Step>

<Step title="The page: one file, nothing to load" id="page">

The page is opened in a frame that refuses everything it asks of the network. So the page holds all it shows:

| In the page | Allowed |
|---|---|
| Style and script | inline, in `<style>` and `<script>` |
| Pictures | inline SVG, or `data:` addresses |
| A font, a script, a picture or a style at an address | does not load |
| A form, a link that leaves the page, a request to a server | refused |
| Size | 512 KB at most |

The window opens the page with the language it shows as the address's fragment, `#en` or `#fr`, and the system's light or dark look reaches it as `prefers-color-scheme`. A page in both languages needs no script:

```html [dashboards/orders-week.html]
<style>
  main { display: none; }
  main:target, body:not(:has(main:target)) main#en { display: block; }
  @media (prefers-color-scheme: dark) { body { background: #0a0a09; color: #f5f1e8; } }
</style>
<main id="en"><h1>Orders of the week</h1> … </main>
<main id="fr"><h1>Commandes de la semaine</h1> … </main>
```

A script in the page runs with no access to the server, to the window or to any stored data: it can draw and compute from what the page holds, and nothing else. A page never holds a secret.

</Step>

<Step title="The manifest" id="manifest">

```json [dashboards/orders-week.json]
{
  "schema": "alta.dashboard/0.1",
  "title": { "en": "Orders of the week", "fr": "Commandes de la semaine" },
  "updatedAt": "2026-12-21T08:00:00Z"
}
```

- `title` is one line of 80 characters at most: a string, or `{ en, fr }`.
- `updatedAt` says when the figures were last written. Without it, the date of the page's file is shown.
- `agent` (`"<chart>/<agent>"`) is for a dashboard written in a project's folder, where several agents work: it names the one that made it. In an agent's own working folder, the dashboard is that agent's.

A manifest with another key, or a title that is too long, is <ErrorRef id="dashboard.field" />, and the dashboard is not listed.

</Step>

<Step title="Check the chart and the manifest" id="check">

```sh [Terminal]
alta lint reporter dashboards/orders-week.json
```

`alta lint` prints `ok   reporter (chart)`, `ok   dashboards/orders-week.json (dashboard)`, and a last line that starts with `2 checked, 0 errors`.

</Step>

</Steps>

## What the owner sees

The page **Dashboards** of the window shows the dashboards of the current space as cards, with their agent, their project and when they were updated. A card opens the dashboard at full size.

A dashboard that is missing one of its two files, is too large, or has a manifest that does not pass is left out of the list.

## On the machine

- The server reads `dashboards/` directly inside the working folder of each agent of the space, inside the folder of each of its projects, and inside the own folder of each chart that has an agent there (`~/.local/share/alta/spaces/<space>/charts/<chart>/`), where a script step of a flow can write one. A link is never followed.
- `GET /api/dashboards?space=<id>` lists them. Each page is served at an address of its own, with a policy that makes the frame an origin of its own: no request, no form, no navigation of the window.
- A dashboard is data the agent wrote, shown as it is. The server runs nothing of it.

The chart and the dashboard of this page are in the repository: [`examples/dashboards`](https://github.com/altasystem-ai/alta/tree/main/examples/dashboards).

<NextSteps :items="[
  { title: 'Install an agent in a space', text: 'Where an agent works, and with whom.', link: '/charts/guides/spaces', kind: 'guide' },
  { title: 'Share what a space knows', text: 'What the agents of a space read and write together.', link: '/charts/guides/space-knowledge', kind: 'guide' },
  { title: 'alta.dashboard/0.1', text: 'The format: the two files, the list, the frame.', link: '/reference/advanced/specs/alta-dashboard-0.1', kind: 'reference' },
]" />
