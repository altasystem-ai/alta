---
title: Sign an agent in to a site
type: guide
description: "Declare a browser need with its sites, check it with alta lint, and read the sign-in steps the owner gets for each site."
---

# Sign an agent in to a site

By the end of this page, the `morning-brief` chart asks for a browser signed in to two sites, `alta lint` accepts it, and you have read the sign-in steps its owner gets.

Some work happens on a website with no API: a webmail, a tablet's cloud, a supplier's portal. An agent can do it in a browser signed in to that site. You name the sites. The engine picks a browser that fits the owner's machine, and the owner signs in to each site once, in the real site: the chart never holds a password.

<Prereqs time="5 minutes">

- The `morning-brief` chart of the [Quickstart](/start/quickstart), or any agent chart made with `alta chart new --kind agent`.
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

The first line starts with `ok`: the chart is valid. Lint adds a warning (<ErrorRef id="chart.need-sites" />): a browser signed in nowhere rarely helps, and the consent step could not say where it goes.

</Step>

<Step title="Name the sites" id="sites">

`sites` lists where the agent must be signed in. Sites are online, so set the chart's level first: in `chart.json`, change `"locality"` from `"local-first"` to `"cloud"`. The browser still runs on the owner's machine. With `local-first` left in place, lint adds <ErrorRef id="chart.locality-floor" /> to the two results below.

A site is a host name: no `https://`, no path. Write an address instead and lint refuses it:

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

The first line starts with `FAIL` and the exit code is 1: the same rule is now an error. Write the host names, in lower case, 1 to 8 of them. The two fields then read:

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

The last line counts `0 errors`. The remaining warning is the placeholder source, filled when you [publish](/marketplace/publish).

</Step>

<Step title="Read what the owner gets" id="owner">

`alta template` prints the plan the owner reads before installing. It writes nothing. On a Mac, the agent gets a Chrome profile of its own, apart from the owner's: no popup, and the owner's own browsing stays out of reach. Each site is one sign-in step, done by the owner:

```sh [Terminal]
alta template morning-brief
```

<!-- example: docs-site/.generated/browser/template-mac.txt -->
```text [Output: needs, network, sign-ins]
(drawn from the CLI)
```

Three sections of the plan are shown here. Under `needs`, the browser line names both sites. Under `network`, each site is an online service, with what leaves the machine. Under `sign-ins`, `need-browser-site-1` and `need-browser-site-2` are the two steps the owner does. Each runs `browser.signin`: a window of the agent's browser opens on the site, the owner signs in and quits the window, and the engine then reads, without any cookie's value, that the profile keeps a session for the site and until when. System › Sources lists each site with its state and a button to sign in again.

On a hosted machine, the agent's browser is the one of the owner's server, and the plan says so:

```sh [Terminal]
alta template morning-brief --host hosted-paid
```

<!-- example: docs-site/.generated/browser/template-hosted.txt -->
```text [Output: needs, sign-ins]
(drawn from the CLI)
```

<Callout type="soon">

The live view named in these sign-in steps is designed, not built yet. `--host hosted-paid` already prints the plan of a hosted machine, so a chart can be checked against it today.

</Callout>

On either machine, the owner types their password into the real site. On a hosted machine, the engine cannot see the session yet, so a site's step is done when the owner says so.

</Step>

</Steps>

## Good to know

- Each site is an online service on the consent step, with what leaves the machine: what the agent does on the site, in the owner's name. A new version that adds a site goes through the consent step again.
- Write `"optional": true` when the chart works without the browser: the chart may then stay `local-first`. An owner who chose 100% local, or a machine with no browser for the agent (a Linux server), installs the chart without it.
- Features: `downloads`, `uploads`, `headful` (a window on the owner's screen). A hosted machine has no `headful`: a chart that requires it cannot be installed there.
- An owner may turn on, for their whole machine, the extension that drives their own Chrome. It is never the default, it reaches every site they are signed in to, and the consent step says so each time.
- A chart names that extension only with `"accept": ["owner-chrome"]`: its risk becomes high and, with that provider alone in `accept`, a machine where the extension is off cannot install the chart.

<NextSteps :items="[
  { title: 'Needs', text: 'A mind, a channel, a browser: what the owner binds.', link: '/charts/concepts/needs', kind: 'concept' },
  { title: 'Declare online services', text: 'Locality and the services a chart declares.', link: '/charts/guides/declare-services', kind: 'guide' },
  { title: 'Errors of alta lint', text: 'chart.need-sites and the others.', link: '/reference/errors#chart-need-sites', kind: 'reference' },
]" />
