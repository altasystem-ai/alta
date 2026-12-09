---
title: "CLI"
type: "index"
---


# La commande `alta`

[Installe-la](/fr/start/install), puis lance `alta help`. Chaque commande ci-dessous affiche aussi `alta help` avec `--json`, pour un agent ou un script.

<p class="alta-lang-note">Les descriptions et les sorties sont en anglais, comme la CLI.</p>

| Commande | Ce qu'elle fait |
|---|---|
| [`alta chart`](/fr/reference/cli/chart) | creates a chart from a skeleton (kinds: agent, team, module, skill, content, quest-pack, universe), reads one without installing it, plans its install on a runtime, or pins a release at its version |
| [`alta lint`](/fr/reference/cli/lint) | validates every chart and content file (a chart folder, a .json with a "schema", a universe folder); exit 1 on a problem |
| [`alta package`](/fr/reference/cli/package) | lints, then writes a deterministic archive; prints its sha256 and the tree digest (source.sha256) |
| [`alta template`](/fr/reference/cli/template) | what installing the chart does on a machine: the runtime it runs on, its values, the charts it requires, its sign-ins, parts and proofs, what it repairs by itself and what it always asks (read only; alias: chart plan) |
| [`alta install`](/fr/reference/cli/install) | installs a chart through the machine's server: prints the plan; with --yes, runs each change in order and shows its proofs |
| [`alta upgrade`](/fr/reference/cli/upgrade) | a new revision of an installed release: the chart's current version, its values kept unless --values changes them; parts already there are kept, an agent whose files change is written again. Skipped when pinned; a lower version is refused (that is a rollback); stops when its agent files were edited by hand |
| [`alta rollback`](/fr/reference/cli/rollback) | goes back to an earlier revision of a release (the one before by default): a new revision with its version, values and files, kept on this machine when it was installed; prints the plan, runs it with --yes |
| [`alta uninstall`](/fr/reference/cli/uninstall) | runs each part's undo in reverse order, then moves the release record to the archive (nothing is deleted) |
| [`alta status`](/fr/reference/cli/status) | this machine's state from its server: per release, then per object with what differs, sync (as installed?) and health (does it work?), with the time it was read; --todo: what is left to do; --history: each revision of one release (read only) |
| [`alta repo`](/fr/reference/cli/repo) | where this machine installs charts from: its folders and the repositories you add; update fetches their indexes (the only network use, with pull) |
| [`alta search`](/fr/reference/cli/search) | the charts of this machine's folders and of the repositories added, from their cached indexes; reads nothing from the network |
| [`alta pull`](/fr/reference/cli/pull) | downloads a chart from a repository added here, checks its sha256 and its tree digest against the index, lints it and keeps it for alta install |
| [`alta verify`](/fr/reference/cli/verify) | recomputes the tree digest, checks it is the one an attestation signed and who signed it (offline); prints the chart's risk level; exit 1 if not verified |
| [`alta attest`](/fr/reference/cli/attest) | for publishers and reviewers: signs a statement that names the chart's id, version and tree digest; writes `<id>`-`<version>`.`<type>`.intoto.json |
| [`alta repairs`](/fr/reference/cli/repairs) | what is repaired when a release's proof fails: the machine's policy (auto: a safe repair runs by itself and is reported; ask: every repair is asked), and the repairs you allow under ask |
| [`alta runtime`](/fr/reference/cli/runtime) | the runtimes agents run on: the adapters of the registry and what each can do, a skeleton adapter, the conformance charts against an adapter |
| [`alta new`](/fr/reference/cli/new) | creates content from a skeleton; genres: chart, quest-pack, onboarding, cinematics, universe, mission, signin (`alta new chart` is `alta chart new`) |
| [`alta dev`](/fr/reference/cli/dev) | plays the game in demo with this content, in a temporary copy, read only |
| [`alta publish`](/fr/reference/cli/publish) | dry run: checks the folder is committed and pushed, prints the source block; sends nothing |
| [`alta schemas`](/fr/reference/cli/schemas) | writes the JSON Schemas (default docs/standards/schemas/) |
| [`alta telemetry`](/fr/reference/cli/telemetry) | turns the anonymous usage counts on or off, or says whether they are sent; off until you answer, DO_NOT_TRACK=1 wins |
| `alta mcp` | Le serveur MCP auteur : [installation du MCP](/fr/reference/mcp/setup). |

**Codes de sortie :** `0` ok · `1` problèmes trouvés · `2` mauvais usage · `3` pas dans cette version

## Standards lus {#standards}

| Sorte | Actuel | Acceptés |
|---|---|---|
| game | `alta.game/0.3` | `alta.game/0.1`, `alta.game/0.2`, `alta.game/0.3` |
| quests | `alta.quests/0.3` | `alta.quests/0.2`, `alta.quests/0.3` |
| onboarding | `alta.onboarding/0.3` | `alta.onboarding/0.1`, `alta.onboarding/0.2`, `alta.onboarding/0.3` |
| cinematics | `alta.cinematics/0.1` | `alta.cinematics/0.1` |
| universe | `alta.universe/0.1` | `alta.universe/0.1` |
| chart | `alta.chart/0.1` | `alta.chart/0.1` |
| catalog | `alta.catalog/0.2` | `alta.catalog/0.2` |
| license | `alta.license/0.2` | `alta.license/0.2` |
| index | `alta.index/0.1` | `alta.index/0.1` |
| repos | `alta.repos/0.1` | `alta.repos/0.1` |
| system | `alta.system/1` | `alta.system/1` |
| flow | `alta.flow/0.1` | `alta.flow/0.1` |
