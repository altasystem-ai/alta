---
title: Sign in to a site for your agent
type: guide
description: "Give your agent a browser signed in to the sites it works on: declare a browser need with its sites, check it with alta lint, and read the sign-in steps the owner gets."
---

# Sign in to a site for your agent

Some work happens on a website with no API: a webmail, a tablet's cloud, a supplier's portal. Your agent can do it in a browser signed in to that site. You don't pick the browser and you never see a password: you name the sites, the engine gives the agent a browser that fits the owner's machine, and the owner signs in to each site once, themselves.

<Prereqs time="5 minutes">

- The `morning-brief` chart of [your first chart](/charts/quickstart), or any agent chart made with `alta chart new --kind agent`.
- [Needs](/charts/concepts/needs): a browser is a need, like a mind.

</Prereqs>

<Steps>

<Step title="Ask for a browser" id="need">

Add a browser need to `needs`, with nothing in it yet:

```json [morning-brief/chart.json: needs.browser]
"browser": {}
```

```sh [Terminal]
alta lint morning-brief
```

<!-- example: docs-site/.generated/browser/lint-no-site.txt -->
```text [Output]
(drawn from the CLI)
```

Valid, but lint warns: a browser signed in nowhere rarely helps, and the owner could not see where it goes.

</Step>

<Step title="Name the sites" id="sites">

`sites` lists where the agent must be signed in. A site is a host name: no `https://`, no path. Write an address instead and lint refuses it:

```json [morning-brief/chart.json: needs.browser]
"browser": { "sites": ["https://mail.google.com/mail"] }
```

```sh [Terminal]
alta lint morning-brief
```

<!-- example: docs-site/.generated/browser/lint-bad-site.txt -->
```text [Output]
(drawn from the CLI)
```

Write the host names, and say `"locality": "cloud"`: the browser runs on the owner's machine, but the sites are online.

<!-- example: docs-site/.generated/browser/needs.json -->
```json [morning-brief/chart.json: locality, needs]
(drawn from the CLI)
```

```sh [Terminal]
alta lint morning-brief
```

<!-- example: docs-site/.generated/browser/lint-ok.txt -->
```text [Output]
(drawn from the CLI)
```

The remaining warning is the placeholder source, filled when you [publish](/marketplace/publish).

</Step>

<Step title="Read what the owner gets" id="owner">

On a Mac, the agent gets a Chrome profile of its own, apart from the owner's: no popup, and the owner's own browsing stays out of reach. Each site is one sign-in step, done by the owner:

```sh [Terminal]
alta template morning-brief
```

<!-- example: docs-site/.generated/browser/template-mac.txt -->
```text [Output: needs, network, sign-ins]
(drawn from the CLI)
```

On a hosted machine, the agent's browser is the one of the owner's server. The owner signs in through a live view of it, in a window of the app:

```sh [Terminal]
alta template morning-brief --host hosted-paid
```

<!-- example: docs-site/.generated/browser/template-hosted.txt -->
```text [Output: needs, sign-ins]
(drawn from the CLI)
```

The owner types their password into the real site. The engine cannot see the session, so a site's step is done when the owner says so.

</Step>

</Steps>

## Good to know

- Each site is an online service on the consent step, with what leaves the machine: what the agent does on the site, as the owner. A new version that adds a site asks the owner again.
- `"optional": true` when the chart works without the browser: the morning brief example reads the inbox only if the owner signs it in. A machine with no browser for the agent (a Linux server) then installs the chart without it.
- Features: `downloads`, `uploads`, `headful` (a window on the owner's screen; not on a hosted machine).
- An owner may turn on, for their whole machine, the extension that drives their own Chrome. It is never the default, it reaches every site they are signed in to, and the consent step says so each time. Your chart never asks for it unless you write `"accept": ["owner-chrome"]`, which raises its risk to high.

<NextSteps :items="[
  { title: 'Needs', text: 'A mind, a channel, a browser: what the owner binds.', link: '/charts/concepts/needs', kind: 'concept' },
  { title: 'Say what your chart needs online', text: 'Locality and the services you declare.', link: '/charts/guides/declare-services', kind: 'guide' },
  { title: 'Errors of alta lint', text: 'chart.need-sites and the others.', link: '/reference/errors#chart-need-sites', kind: 'reference' },
]" />
