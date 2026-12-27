---
title: "CLI"
type: "index"
---


# La commande `alta`

[L'installer](/fr/start/install), puis lancer `alta help`. `alta help <commande>` (ou `alta <commande> --help`) affiche une commande avec ses arguments, ses options et ses exemples ; `alta help --json` les affiche toutes, pour un agent ou un script.

<p class="alta-lang-note">Les descriptions et les sorties sont en anglais, comme la CLI.</p>

| Commande | Ce qu'elle fait |
|---|---|
| [`alta chart`](/fr/reference/cli/chart) | creates a chart from a skeleton (kinds: agent, team, module, skill, content), reads one without installing it, plans its install on a runtime, pins a release at its version, or puts away the copy of a folder installed |
| [`alta lint`](/fr/reference/cli/lint) | validates every chart and content file (a chart folder, a .json with a "schema", a folder an app recognises); exit 1 on a problem |
| [`alta package`](/fr/reference/cli/package) | lints, then writes a deterministic archive; prints its sha256 and the digest of the folder |
| [`alta template`](/fr/reference/cli/template) | what installing the chart does on a machine: the runtime it runs on, its values, the charts it requires, its sign-ins, parts and proofs, what it repairs by itself and what it always asks (read only; alias: chart plan) |
| [`alta install`](/fr/reference/cli/install) | installs a chart through the machine's server: prints the plan; with --yes, runs each change in order and shows its proofs. A chart folder is linted, then copied to `~/.local/share/alta/charts/local/<id>/` where the server reads it. An Agent Plugin (a folder with plugin.json, or the https address of its Git repository) is installed as a chart made for it |
| [`alta upgrade`](/fr/reference/cli/upgrade) | a new revision of an installed release: the chart's current version, its values kept unless --values changes them; parts already there are kept, an agent whose files change is written again. Skipped when pinned; a lower version is refused (that is a rollback); stops when its agent files were edited by hand |
| [`alta rollback`](/fr/reference/cli/rollback) | goes back to an earlier revision of a release (the one before by default): a new revision with its version, values and files, kept on this machine when it was installed; prints the plan, runs it with --yes |
| [`alta uninstall`](/fr/reference/cli/uninstall) | runs each part's undo in reverse order (an agent's workspace is copied to the archive before the runtime deletes the agent), then moves the release record to the archive |
| [`alta status`](/fr/reference/cli/status) | this machine's state from its server: per release, then per object with what differs, sync (as installed?) and health (does it work?), with the time it was read; --todo: what is left to do; --history: each revision of one release (read only) |
| [`alta repo`](/fr/reference/cli/repo) | where this machine installs charts from: its folders and the repositories you add; update fetches their indexes (the only network use, with pull) |
| [`alta search`](/fr/reference/cli/search) | the charts of this machine's folders and of the repositories added, from their cached indexes; reads nothing from the network |
| [`alta pull`](/fr/reference/cli/pull) | downloads a chart from a repository added here, checks its sha256 and its tree digest against the index, lints it and keeps it for alta install |
| [`alta verify`](/fr/reference/cli/verify) | recomputes the tree digest, checks it is the one an attestation signed and who signed it (offline); prints the chart's risk level; exit 1 if not verified |
| [`alta attest`](/fr/reference/cli/attest) | for publishers and reviewers: signs a statement that names the chart's id, version and tree digest; writes `<id>-<version>.<type>.intoto.json` |
| [`alta repairs`](/fr/reference/cli/repairs) | what is repaired when a release's proof fails: the machine's policy (auto: a safe repair runs by itself and is reported; ask: every repair is asked), and the repairs you allow under ask |
| [`alta flow`](/fr/reference/cli/flow) | the flows of this machine and their runs, through its server: start a run, follow it step by step, answer the step that waits for a person, take a failed run up again, cancel it |
| [`alta space`](/fr/reference/cli/space) | the spaces of this machine, through its server: each keeps its charts, its knowledge, its connections and its place to talk apart from the others; list them, add one, rename one, remove one once its charts are removed (its folders go to the archive, nothing is deleted) |
| [`alta system`](/fr/reference/cli/system) | the machine's settings, through its server: which provider each kind of account goes to by default (what the agents think, speak, listen and search with); the plan of a change first, then, with --yes, the change for every agent that follows the default |
| [`alta project`](/fr/reference/cli/project) | the projects of a space, through its server: the folders of the owner's, under git, that the space works on; a chart installed once per project (a development team) goes into one. Add one, rename one, remove one once its charts are removed (its folder is never moved or deleted), ask its development team to do something |
| [`alta knowledge`](/fr/reference/cli/knowledge) | what a space knows, through the machine's server: the blocks of its profile and their states, its documents, a search by words, the owner's confirmation of a proposed block |
| [`alta decisions`](/fr/reference/cli/decisions) | what waits for the owner, every space together (a person's step of a flow, a step of an install to do again, a profile block to confirm), as the machine's server wrote it; put an item aside; the budget of messages outside the apps |
| [`alta alerts`](/fr/reference/cli/alerts) | the owner's alert modes: agents always write in their channels; the mode of now says what alerts at once, what waits for the next brief, and what is there to be read |
| [`alta agreements`](/fr/reference/cli/agreements) | standing agreements: the owner's yes, given once, to one review of one flow of one instance, at most so many times per window and until a date; never past a payment, a sign-in or a new destination of data |
| [`alta runtime`](/fr/reference/cli/runtime) | the runtimes agents run on: the adapters of the registry and what each can do, a skeleton adapter, the conformance charts against an adapter |
| [`alta publish`](/fr/reference/cli/publish) | dry run: checks the folder is committed and pushed, prints the pointer a charts repository keeps; sends nothing |
| [`alta schemas`](/fr/reference/cli/schemas) | writes the JSON Schemas (default docs/standards/schemas/) |
| [`alta telemetry`](/fr/reference/cli/telemetry) | turns the anonymous usage counts on or off, or says whether they are sent; off until you answer, DO_NOT_TRACK=1 wins |
| `alta mcp` | Le serveur MCP auteur : [installation du MCP](/fr/reference/mcp/setup). |
| `alta <app> …` | Les commandes d'une app, dans sa propre doc : [/world/](/world/fr/reference/cli/). |

**Codes de sortie :** `0` ok · `1` problèmes trouvés · `2` mauvais usage · `3` pas dans cette version

## Standards lus {#standards}

| Sorte | Actuel | Acceptés |
|---|---|---|
| chart | `alta.chart/0.2` | `alta.chart/0.2` |
| catalog | `alta.catalog/0.2` | `alta.catalog/0.2` |
| license | `alta.license/0.2` | `alta.license/0.2` |
| index | `alta.index/0.1` | `alta.index/0.1` |
| repos | `alta.repos/0.1` | `alta.repos/0.1` |
| system | `alta.system/1` | `alta.system/1` |
| flow | `alta.flow/0.1` | `alta.flow/0.1` |
| spaces | `alta.spaces/0.1` | `alta.spaces/0.1` |
| thread | `alta.thread/0.1` | `alta.thread/0.1` |
| dashboard | `alta.dashboard/0.1` | `alta.dashboard/0.1` |
| memory | `alta.memory/0.2` | `alta.memory/0.2` |
| app | `alta.app/0.1` | `alta.app/0.1` |
| profile | `alta.profile/0.1` | `alta.profile/0.1` |
| document | `alta.document/0.1` | `alta.document/0.1` |
| decisions | `alta.decisions/0.1` | `alta.decisions/0.1` |
| agreements | `alta.agreements/0.1` | `alta.agreements/0.1` |
