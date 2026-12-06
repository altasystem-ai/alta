# UI kit backlog

Components proposed for `@altasystem/ui` and `@altasystem/ui-core` once the quest rail work has landed. None is
built yet; until then, each of these is text that existing elements already draw (the consent step, the plan card).
Each one follows the kit's rules: a pure machine in `ui-core` when it has states, a light-DOM Custom Element in
`ui`, words in English and French, tokens only, an entry in the manifest and the harness.

| Element (proposed name) | What it shows | Data it reads | States | Notes |
|---|---|---|---|---|
| `<alta-locality>` | A badge and one line: where the chart runs (`local`, `local-first`, `cloud`, or not said), then one row per online service that applies to the chosen values: name, purpose, account needed or not, what leaves the machine, "only to install". | the chart's `locality` and `external` | `local`, `local-first`, `cloud`, `unknown` | The words are already fixed by the chart standard (EN and FR); `alta template` prints the same block. |
| `<alta-audit-card>` | The audit of a chart on two axes: the review status and the computed risk, with the reasons behind each. | an index entry's `audit` and the computed risk | status: `pass`, `review`, `warn`, `malicious`, `pending`, `error`; risk: the computed levels | Install is blocked while the status is `pending`: the card says why and what happens next. |
| `<alta-chart-page>` | A chart before install, in tabs: what it asks (values, sign-ins, permissions), files, versions, audit, report a problem. | the chart, its index entry, its files list | tab selected; loading; not found | Read only; nothing is installed from this page without the plan card and a yes. |
| `<alta-update-card>` | An update of an installed release: the changelog, the difference between the two plans, every widening (a new permission, a new service, more data leaving), and "pin this version". | the installed release, the new version's plan | `up-to-date`, `available`, `widens`, `pinned`, `blocked` | A widening is never pre-agreed; a pinned release is never updated, even forced. |
| `<alta-tool-approval>` | A tool call an agent asks to run: the tool, its arguments without secrets, the chart that asked, allow once or refuse. | a pending approval from the owner's server | `asking`, `allowed`, `refused`, `expired` | Depends on what the agent runtime actually enforces; designed after that is checked. |

Order proposed: locality badge and audit card first (they make the market window honest), then the update card,
then the chart page, then the tool approval.
