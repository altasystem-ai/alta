# RFC 0001: Locality and external services

| | |
|---|---|
| State | comment |
| Format | `alta.chart/0.1` (additive) |
| Issue | to be linked when the repository is public |
| Authors | the maintainers |

## Problem

A person about to install a chart cannot tell whether it will work with the network off, which online services it
talks to, whether they need an account there, or what leaves their machine. The chart format has `requires`
(versions and other charts), `support.needs` (a terminal, a GUI) and `resources` (CPU, memory), but nothing about
the network. A catalogue cannot offer a "works offline" filter either.

Example: a voice chart that downloads a model once and then runs locally, and a mail-summary chart that cannot work
without a cloud model and the mail provider's API, look the same on the consent step today.

## Proposal

Two new optional top-level keys of `chart.json`:

```
locality?: "local" | "local-first" | "cloud"

external?: {
  services: [ {
    id:        ^[a-z][a-z0-9-]{1,31}$            unique in the chart
    name:      string, 1 to 60 characters        the brand name, not translated
    purpose:   Text                              why the chart talks to it, one sentence, en and fr
    homepage?: https URL, no credentials
    hosts:     string[], 1 to 16                 lower-case host names; one leading "*." allowed; no IP, no port,
                                                 no path; https is implied
    phase:     ("install" | "run")[]             not empty
    required?: boolean (default true)
    account?:  "none" | "free" | "paid"          default "none": does the owner need an account there
    signin?:   "<sign-in id>"                    the chart's own sign-in that connects this account
    data?:     DataKind[]                        what leaves the machine at run time
    when?:     When                              same grammar as elsewhere in the format
  } ]                                            at most 24
}

DataKind (closed): "none" | "prompts" | "files" | "messages" | "contacts" | "calendar" | "audio" | "images"
                 | "location" | "identifiers" | "usage"
```

The names avoid the existing `requires`, `support.needs` and `resources`.

### What the three levels promise

They describe **run time**. Installing may still download something; that is a service with `phase: ["install"]`.

| `locality` | Promise | In terms of `external` |
|---|---|---|
| `local` | once installed, it works with the network off and never needs it | no service whose `phase` contains `run` |
| `local-first` | everything it must do works with the network off; some extras use the network | at least one `run` service, and every `run` service has `required: false` |
| `cloud` | it does not work without the services listed | at least one `run` service with `required: true` |

A chart without `locality` is "not declared": it is shown that way and never matches a locality filter.

Secrets stay out of the chart, as today: `external` names an account, never a key. A credential reaches the machine
through a `signins` entry (`signin` links the two) or through the tool's own login.

### The locality floor: what code can prove

A validator cannot see everything (a skill's text may tell the agent to call any web API), but it can compute a
**floor** from the closed lists, and refuse a chart that claims to be more local than the floor. A pure function
`localityFloor(chart, tables)` returns the level and its reasons:

| Evidence in the chart | Source of truth | Effect on the floor | Must be covered by a service |
|---|---|---|---|
| a part or repair whose executor reaches the network | new fields `net?: "install" \| "run"` and `hosts?` on each executor of the closed list | `run` → at least `cloud` if the part is not optional; `install` → none | yes, matching `phase` and hosts |
| a sign-in whose tool has hosts | the sign-in table | `cloud` if the sign-in is required, else `local-first` | yes |
| an agent model whose provider is not local | closed list of local providers (starts with `ollama`) | required model → `cloud` | yes |
| an agent channel other than `none` | `telegram`, `whatsapp` | `cloud` | yes |
| an allowed tool that reaches the network | closed list of network tools (starts with `browser`, `web_search`, `web_fetch`) | at least `local-first` | no (the agent chooses the hosts), but the chart cannot be `local` |
| `package.type: "openclaw-skill"` | | install only | yes, `phase: install` |

Values: a service with a `when` only counts when its value holds. `localityOf(chart, values)` gives the level of one
release from the values the owner chose. The declared `locality` must hold for the chart's default values; a
catalogue may also record the range over every choice, so that a chart whose model can be local or not shows
"local possible".

## Rules

| Rule | Level | Says |
|---|---|---|
| `chart.locality` | error | not one of the three words, or present on a data chart (`quest-pack`, `universe`, `cosmetic` are local by construction) |
| `chart.locality-required` | error for a `shareable` or community chart, warning otherwise | no `locality` |
| `chart.locality-floor` | error | the declared level is more local than the floor; lists the reasons |
| `chart.locality-local` | error | `local` with a `run` service |
| `chart.locality-first` | error | `local-first` with a required `run` service, or with no `run` service (say `local`) |
| `chart.locality-cloud` | warning | `cloud` with no required `run` service (say `local-first`) |
| `external.service` | error | malformed id, name, purpose (needs en and fr), phase or account; duplicate id; more than 24 |
| `external.hosts` | error | not a lower-case host name; a port, a path, an IP; more than one wildcard; a wildcard on a public suffix |
| `external.homepage` | error | not https, or credentials in the address |
| `external.signin` | error | names no sign-in of the chart; or a sign-in with hosts is covered by no service |
| `external.undeclared` | error | an executor, model, channel or package that reaches the network has no service covering its hosts and phase |
| `external.data` | error | a `run` service without `data`; `none` next to another kind; an unknown kind |
| `external.when` | error | `when` names an unknown value or choice |

## Compatibility

- Additive in `alta.chart/0.1`: a chart without these keys stays valid (with the warning `chart.locality-required`
  for a personal chart).
- Validators refuse unknown keys, so a chart that uses them is refused by an older CLI or server. The author sets
  `requires.alta` to the first version that reads them (rule of
  [SPEC-VERSIONING](../docs/oss/SPEC-VERSIONING.md)).
- **Widening**: a new service, a new host on a service, a new data kind, a service that becomes required, or
  `locality` moving towards `cloud` is a widening. The consent step is shown again; a repair or a background update
  never applies it.
- In `alta.chart/0.2` (a later RFC), `locality` becomes required on every kind that is not a data chart.

## Security and privacy

- `locality` is **a declaration checked against what the chart names, not a firewall**. On a person's computer,
  nothing stops an agent from reaching a host the chart did not list: the boundary stays OpenClaw's own sandbox and
  tool policy. The format page and the docs say this in those words.
- What raises the confidence: the floor above (at lint time, on the machine and in the catalogue, recomputed, never
  copied from the author), and later a network-off install test for `local` and `local-first` charts in the
  catalogue's review.
- `external` never carries a secret; `homepage` refuses credentials in the URL; hosts are names only.

## How it is shown

On the consent step of the install quest, one line, then one row per service that applies to the chosen values
(name, purpose, account needed or not, what leaves the machine, "only to install" when `phase` is install alone):

| `locality` | English | French |
|---|---|---|
| `local` | Runs on your machine only. | Tourne seulement sur ta machine. |
| `local-first` | Works with the network off. Some extras use online services. | Marche sans réseau. Quelques extras passent par des services en ligne. |
| `cloud` | Needs online services to work. | A besoin de services en ligne pour marcher. |
| absent | Its author did not say whether it uses the network. | Son auteur n'a pas dit s'il utilise le réseau. |

`alta template` prints the same block.

## Alternatives

- **One boolean `offline`.** Too coarse: "works offline except for optional extras" is the most common honest
  answer.
- **Reuse `requires`.** `requires` is about versions and other charts; mixing services in would break its readers.
- **An egress allow-list enforced on the machine.** Desirable, but not possible on a person's Mac without a network
  extension; it stays a later option for hosted machines, where the allow-list can be the union of the hosts of the
  installed charts.
- **Trust the author.** That is what "not declared" already is; the floor costs little and catches honest mistakes.

## Implementation and examples

- `core/charts/external.ts`: `localityFloor`, `localityOf`, the closed lists of local providers and network tools.
- `core/runs/executors.ts`: `net` and `hosts` on every executor.
- `checkChart` and the SDK rules above, with fixes and errors anchors; the JSON schema; the reference pages.
- The engine passes the fields through.
- Every chart of the repository (`modules/`, `engine/`, `agents/`, `examples/`) declares `locality`, and `external`
  where it applies (for example a local voice chart: `local` with an install-phase service for the model download).

## Open questions

- Should `account: "paid"` be shown before the consent step, for example in a catalogue listing?
- Is `identifiers` precise enough, or should device identifiers and account identifiers be separate kinds?

## Changes during comment

None yet.
