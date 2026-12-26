---
title: "Erreurs"
type: "reference"
outline: [2,2]
pageClass: "alta-errors"
---


# Erreurs

Chaque problème que `alta lint` peut signaler sur les fichiers du protocole : charts, catalogues, licences, index, flows, étapes et vérifications. Chaque ligne de sa sortie finit par l'identifiant de la règle entre crochets, `[chart.kind]`, et un lien vers sa section ici. Les règles des fichiers propres à une app sont sur la page des erreurs de sa doc (l'app `alta.world` : [ses erreurs](/world/fr/reference/errors)).

<p class="alta-lang-note">Les descriptions des règles sont en anglais, comme les messages de la CLI.</p>

## Lire un problème

`alta lint` affiche le fichier, le champ, le message du validateur et la règle, puis comment réparer et le lien vers cette page :

<!-- example: docs-site/.generated/chart-quickstart/lint-broken.txt -->
```text [Output]
(drawn from the quickstart)
```

Quand une étape fait quelque chose (`inputs`, `run`, `check`, `human`), trois lignes de plus disent où, quel cas, et quoi écrire à la place : `in` nomme l'étape et ce qui la contient, `detail` le cas exact, `hint` les valeurs que ce fichier peut utiliser (les champs de l'étape, les arguments de l'exécuteur, un nom proche).

## Fichiers {#standard-file}

### `file.found` {#file-found}

The path given to `alta lint` does not exist.

**Réparer :** Check the spelling of the path, relative to the folder you run the command from.

### `file.json` {#file-json}

The file is not valid JSON.

**Réparer :** Look for a missing comma, a trailing comma or an unclosed quote near the position printed.

### `file.shape` {#file-shape}

The file is JSON but not the shape its schema expects.

**Réparer :** Start again from the skeleton (`alta chart new`, or the one of the app that reads the file) and compare.

### `file.object` {#file-object}

The document is not a JSON object.

**Réparer :** Put the content in braces: `{ "schema": …, … }`.

### `file.schema` {#file-schema}

The `schema` field is missing or names an unknown standard.

**Réparer :** Write the schema of the file, e.g. `"schema": "alta.chart/0.2"`.

### `env.chart-folder` {#env-chart-folder}

A chart was checked without its folder, so the files it names are not checked.

**Réparer :** Run `alta lint <chart folder>` on the folder that holds chart.json.

### `core` {#core}

A problem the rule table does not know yet: the validator's message is printed as is.

**Réparer :** Read the message and the field; if it is unclear, open an issue with the file.

## Étapes et vérifications {#standard-steps}

Standard : [Étapes et vérifications](/fr/reference/standards/checks)

### `step.id` {#step-id}

A step `id` is missing or malformed.

**Réparer :** Give the step a short lower-case id, unique in its list of steps, e.g. `"id": "read"`.

### `step.kind` {#step-kind}

The step's `kind` is missing or misspelled, or is a kind of an app that is not registered here.

**Réparer :** Write `"kind"` with one of: manual, choice, check, action, command, link, or a kind the app that reads the file registers (the hint lists them).

### `step.host` {#step-host}

The step's `host` is not a host condition.

**Réparer :** Use local, hosted, hosted-free or hosted-paid, or leave `host` out: the step then exists everywhere.

### `step.per-os` {#step-per-os}

A per-system table (`cmd`, `open`, `run`) misses a system the steps support.

**Réparer :** Give a value for every system listed in `support.platforms`.

### `step.os` {#step-os}

The step names a system the engine does not know.

**Réparer :** Use macos, linux or windows in `os`.

### `step.open-https` {#step-open-https}

A link step opens something other than an https address.

**Réparer :** Write a full `https://` address in `open`.

### `step.run-executor` {#step-run-executor}

The step runs an executor that is not in the closed list.

**Réparer :** Use an executor of the closed list in `run.do`.

### `step.run-os` {#step-run-os}

The executor does not run on one of the systems of the step.

**Réparer :** Restrict the step with `os`, or use an executor that runs there.

### `check.type` {#check-type}

The check names a type neither the protocol nor a registered app knows, so the step could never be proven. A check type an app adds is known only where that app registered it.

**Réparer :** Use a check type of the closed list, e.g. `"check": { "type": "bin", "name": "codex" }`; for an app's check type, import the entry the message names before checking (or check the file with that app's own command).

### `check.signin` {#check-signin}

A `signin` check must name the sign-in tool it proves: `tool` (claude, codex, gh, openai, voyage, gemini, elevenlabs, antigravity, postgres, wacli, rmapi, plaud, practice), or `mind` (claude or codex), not both.

**Réparer :** Write `"check": { "type": "signin", "tool": "gh" }`.

### `signin.tool` {#signin-tool}

`signin.cli` names a tool that is not in the closed table of sign-in tools of this version.

**Réparer :** Use `"tool"`: claude, codex, gh, openai, voyage, gemini, elevenlabs, antigravity, postgres, wacli, rmapi, plaud or practice. A new tool is added in the engine's code, never by a pack.

### `signin.flow` {#signin-flow}

The tool does not offer this flow (`link-code`, `page-code`, `device-code`, `email-link`, `secret`, `tool-browser`).

**Réparer :** Pick a flow the tool offers: the message lists them, and the reference page has the table.

### `signin.hosts` {#signin-hosts}

A flow that shows a link must declare the hosts its link may point at, each one a host the tool itself uses; a flow without a link takes no hosts.

**Réparer :** Write `"hosts": "claude.ai,platform.claude.com"` with hosts from the tool's list, or remove `hosts`.

### `signin.token` {#signin-token}

The `secret` flow takes the token from a secret input of the step, and only that flow takes a token.

**Réparer :** Add `"inputs": [ { "id": "token", "kind": "secret", … } ]` and `"token": { "input": "token" }`, or remove `token`.

### `signin.proof` {#signin-proof}

A sign-in step is proven by a `signin` check of the same tool, never by the run alone.

**Réparer :** Add `"check": { "type": "signin", "tool": "<the same tool>" }` to the step.

### `check.model` {#check-model}

A `model` check must name the mind the runtime should think with.

**Réparer :** Write `"check": { "type": "model", "mind": "claude" }` (`claude`, `codex`, `gemini`, `antigravity` or `local`).

### `step.manual-reason` {#step-manual-reason}

In 0.3 a manual step says why only the owner can do it, so "I did it" never stays on a step the machine could do.

**Réparer :** Add `"human"`: speak, approve, device, external, judge or before; or give the step a `run` and a `check`.

### `step.human` {#step-human}

`human` is not one of the reasons the standard knows.

**Réparer :** Use speak, approve, device, external, judge or before.

### `step.proven-by` {#step-proven-by}

`provenBy` names a step that is not in this list of steps, makes a loop, ends on a step without a proof, or sits on a step that has its own check.

**Réparer :** Name a step of the same list that has a `check` (or whose kind comes with its proof, a kind an app registers), and remove the step's own `check`.

### `step.words` {#step-words}

`cta` (the verb of the step's button) or `lead` (its one sentence) is empty, too long (32 and 200 characters), not a text, or a `cta` sits on a step without a `run`.

**Réparer :** Write `"cta": { "en": "Start clean", "fr": "Repartir de zéro" }` (one to three words) and `"lead"` as one sentence, on a step with a `run`.

### `step.run-card` {#step-run-card}

A manual step may carry a helper `run` only if it changes nothing (an executor without a plan card).

**Réparer :** Use a helper such as `mac.open-pane` or `app.open`, or make the step an `action`.

### `step.inputs` {#step-inputs}

`inputs` is malformed: not a list, an input id malformed or repeated, a label without English, or inputs on a step that runs nothing.

**Réparer :** Write `"inputs": [ { "id": "name", "kind": "text", "label": { "en": "…", "fr": "…" } } ]` on a step with a `run`.

### `step.input-kind` {#step-input-kind}

An input has an unknown kind, a field its kind does not take, a default of another kind, or does not fit the executor argument it feeds.

**Réparer :** Use text, choice, email, path, time, number, boolean or secret, with the fields of that kind, and an input of the argument's kind.

### `step.input-ref` {#step-input-ref}

A reference in `run.args` names an input the step does not have, an answer is not written `answers.<key>`, or an input is neither used nor saved.

**Réparer :** Write `{ "input": "<id of an input of this step>" }` or `{ "answer": "answers.<key>" }`, and feed every input to an argument (or `saves` it).

### `step.input-get` {#step-input-get}

`get` says where a value is made when another site makes it: an https:// page (no user, no port, 300 characters at most) shown as a button, and what to do there.

**Réparer :** Write `"get": { "url": "https://t.me/BotFather", "how": { "en": "Send /newbot to BotFather, then copy the token it gives.", "fr": "…" } }`.

### `step.input-not` {#step-input-not}

`not` lists values a text field refuses although they fit (names kept for something else): a list of texts and the sentence the field says, on a text input only.

**Réparer :** Write `"not": { "values": ["alta"], "why": { "en": "This name is kept for Alta itself. Pick another one.", "fr": "…" } }` on a `text` input.

### `step.input-secret` {#step-input-secret}

A secret stays between the owner and their machine: never prefilled, kept, shown or written in a file, and it only feeds an argument the executor declares secret.

**Réparer :** Remove `default`, `from`, `saves` and `pattern` from a secret input, bind it to the executor's secret argument, and never write a key or a token in the file.

### `check.bin` {#check-bin}

A `bin` check must name a program.

**Réparer :** Write `"check": { "type": "bin", "name": "codex" }`.

### `check.permission` {#check-permission}

A `permission` check must name a permission of the runtime's app.

**Réparer :** Write `"name"`: microphone, speech, accessibility, screen, notifications, camera or location.

### `check.channel` {#check-channel}

A `channel` check must name a channel, and its `state` is configured, paired or default.

**Réparer :** Write `"check": { "type": "channel", "id": "telegram" }`.

### `check.account` {#check-account}

An `account` check must name a service it knows, and a scope of that service.

**Réparer :** Write `"check": { "type": "account", "service": "google", "scope": "gmail" }` (scope gmail, calendar, search_console, analytics or gmail_send, or none).

### `check.backup` {#check-backup}

A `backup` check takes `maxAgeHours` (a number of hours) and `restoreTested` (true).

**Réparer :** Write `"check": { "type": "backup", "maxAgeHours": 26 }`.

### `check.host` {#check-host}

A `host` check must say the mode: local or hosted.

**Réparer :** Write `"check": { "type": "host", "mode": "hosted" }`.

### `check.alert` {#check-alert}

An `alert` check's `provider`, when given, is a provider that can alert by itself (`telegram`); absent, the check passes for any usable alert channel.

**Réparer :** Write `"check": { "type": "alert" }`, or `{ "type": "alert", "provider": "telegram" }` for one provider.

### `check.transcription` {#check-transcription}

A `transcription` check says where voice notes are transcribed: `local: true` (on the machine) is the only form today.

**Réparer :** Write `"check": { "type": "transcription", "local": true }`.

### `check.embeddings` {#check-embeddings}

An `embeddings` check must name the provider of the memory's embeddings: `ollama` (on the machine), `openai` or `voyage`.

**Réparer :** Write `"check": { "type": "embeddings", "provider": "ollama" }`.

### `check.flow-secret` {#check-flow-secret}

A `flow-secret` check must name the secret, as the flow's service names it.

**Réparer :** Write `"check": { "type": "flow-secret", "name": "SMTP_PASSWORD" }`.

### `check.rerank` {#check-rerank}

A `rerank` check must name the provider of the need `rerank`: `voyage-rerank` or `memory-order`.

**Réparer :** Write `"check": { "type": "rerank", "provider": "voyage-rerank" }`.

### `check.memory` {#check-memory}

A `memory` check takes `provider` (the provider of the memory's embeddings: `ollama`, `openai` or `voyage`) and `upkeep` (`true`), both optional.

**Réparer :** Write `"check": { "type": "memory" }`, or add `"provider": "ollama"` or `"upkeep": true`.

### `check.disk` {#check-disk}

A `disk` check must say how much room is left at least: `minFreeGb`, in gigabytes (1000 at most).

**Réparer :** Write `"check": { "type": "disk", "minFreeGb": 5 }`.

### `check.automations` {#check-automations}

An `automations` check must say what it reads: `state`, `current` or `allowed`.

**Réparer :** Write `"check": { "type": "automations", "state": "current" }`.

### `check.database` {#check-database}

A `database` check must name the provider of the need `database` (`postgres-own` or `postgres-existing`); `feature`, when given, is `vector`, and `name` a database name.

**Réparer :** Write `"check": { "type": "database", "provider": "postgres-own" }`, or add `"feature": "vector"` or `"name": "gbrain"`.

### `check.part` {#check-part}

A `part` check must name a part of the Alta install, and its `inputs` (when given) are `model`, `channel`, `embeddings`, `rerank` or `database`, each a word or `need:<id>`.

**Réparer :** Write `"check": { "type": "part", "id": "memory" }` (machine, mind, tools, memory, agents, map, modules or upkeep), or `{ "type": "part", "id": "agents", "inputs": { "channel": "need:channel" } }`.

### `check.all` {#check-all}

An `all` check lists 1 to 16 checks that must all pass, in one list: none of them is `all`, and each is a valid check of its own.

**Réparer :** Write `"check": { "type": "all", "of": [{ "type": "bin", "name": "ollama" }, { "type": "model", "mind": "local" }] }`; put the checks of an inner `all` in the outer list.

### `check.chart` {#check-chart}

A `chart` check takes `value` or `need` (an id of that chart), one of them and without `version`: it passes when the chart's release holds that answer.

**Réparer :** Write `"check": { "type": "chart", "id": "<chart>", "value": "<value id>" }` (or `"need": "<need id>"`), with an id the chart declares.

### `step.saves` {#step-saves}

`saves: "values.<id>"` writes a value of a chart's release: only a step the engine generates from a chart has it.

**Réparer :** Keep an app's answer in `"saves": "answers.<key>"`; a value of a chart is asked by its own generated step `value-<id>`.

### `step.selector` {#step-selector}

`selector` says which selector a step generated from a chart comes with: the engine sets it, a file never does.

**Réparer :** Remove `selector`; a guide names the step by its id or by a selector in `only`.

### `choice.recommended` {#choice-recommended}

A choice step shows "Recommended" on more than one of its choices on a host, or on a choice that cannot be picked there (greyed by `off`, or by `resources` on the smallest machine).

**Réparer :** Keep `"recommended": true` on one choice only, one that can be picked on every host and every machine where the step shows.

### `choice.host` {#choice-host}

A choice names a host the engine does not know.

**Réparer :** Use local, hosted, hosted-free or hosted-paid in the choice's `host`.

### `choice.off` {#choice-off}

A choice's `off` names an unknown host, or gives its reason without English and French.

**Réparer :** Write `"off": { "host": "hosted-free", "why": { "en": "…", "fr": "…" } }`.

### `choice.soon` {#choice-soon}

A choice's `soon` is not true or false.

**Réparer :** Write `"soon": true` on a choice that is announced and cannot be picked yet, or leave it out.

### `choice.icon` {#choice-icon}

A choice's `icon` is not a name.

**Réparer :** Write a name of lower-case letters, digits and dashes, such as `"icon": "telegram"`; a name the interface does not know shows the first letter of the label.

### `resources.field` {#resources-field}

`resources` is not an object of known resources, or is empty.

**Réparer :** Name at least one of cpu, memory, disk, gpu or arch, e.g. `"resources": { "memory": "16Gi" }`.

### `resources.cpu` {#resources-cpu}

`resources.cpu` is not a number of cores.

**Réparer :** Write cores as `4`, `"4"` or `"500m"` (half a core), at most 1024.

### `resources.memory` {#resources-memory}

`resources.memory` is not a quantity of memory.

**Réparer :** Write a quantity like Kubernetes: `"16Gi"`, `"512Mi"` (binary) or `"16G"` (decimal).

### `resources.disk` {#resources-disk}

`resources.disk` is not a quantity of free disk.

**Réparer :** Write a quantity like Kubernetes: `"20Gi"`, the free space needed on the volume of the owner's home.

### `resources.gpu` {#resources-gpu}

`resources.gpu` only takes `true`.

**Réparer :** Write `"gpu": true` for a GPU the models can use, or leave it out.

### `resources.arch` {#resources-arch}

`resources.arch` is not a list of processor families.

**Réparer :** Write `"arch": ["arm64"]` (Apple Silicon and other ARM processors) or `["x64"]`.

### `choice.none-on-host` {#choice-none-on-host}

On a host, or on the smallest machine, every choice of the step is greyed: the owner could not go on.

**Réparer :** Leave at least one choice without `off` or `resources` there, such as a sign-in to a subscription.

### `step.run-args` {#step-run-args}

The step gives its executor an argument it does not take, or a value outside its list.

**Réparer :** Give only the arguments the executor takes, e.g. `"run": { "do": "llm.signin", "args": { "mind": "claude" } }`.

## Support {#standard-support}

Standard : [Support](/fr/reference/standards/support)

### `support` {#support}

The `support` block is malformed.

**Réparer :** Write `"support": { "platforms": [ { "os": "macos" } ] }`.

### `support.platforms` {#support-platforms}

`support.platforms` is missing or names an unknown system.

**Réparer :** List the systems, e.g. `[{ "os": "macos" }, { "os": "linux" }]`.

### `support.hosted` {#support-hosted}

The `hosted` value does not match the systems or the notes.

**Réparer :** Use ok (needs linux), limited (needs a linux note) or no.

### `support.needs` {#support-needs}

`support.needs` names an unknown need.

**Réparer :** Use a need from the closed list, or remove it.

### `support.notes` {#support-notes}

A note is given for a system that is not supported.

**Réparer :** Only write notes for the systems of `support.platforms`.

## Agent Charts {#standard-chart}

Standard : [Agent Charts](/fr/reference/standards/chart)

### `chart.core` {#chart-core}

A field of an Agent Chart is missing, unknown, or does not hold what it should.

**Réparer :** Write what the message says at the place it names; the core page lists every field.

### `chart.schema` {#chart-schema}

An Agent Chart must say `alta.chart/0.2`.

**Réparer :** Write `"schema": "alta.chart/0.2"` at the top of chart.json.

### `chart.unknown-key` {#chart-unknown-key}

A key the object does not have (a typo is never ignored).

**Réparer :** Check the spelling against the list the message gives, or move a note to `"$comment"`.

### `chart.id` {#chart-id}

The chart name is malformed, reserved, or differs from the folder name.

**Réparer :** Use 2 to 41 lower-case letters, digits and dashes, and name the folder after it. The names tests, docs and index are reserved; names starting with a reserved prefix (alta-, core-, claude-, official-, or a runtime's name and a dash) are kept for official charts.

### `chart.version` {#chart-version}

The version is not semver.

**Réparer :** Write a version such as `"0.1.0"`.

### `chart.kind` {#chart-kind}

The kind is unknown, or the chart lacks a section its kind must have (or has one it must not).

**Réparer :** Leave it out: it is worked out from what the chart holds. A chart of the engine writes module, package, system, runtime, content or bundle, with the sections the message names (a content chart carries one extension at least).

### `chart.status` {#chart-status}

`status` is not ready, draft or soon.

**Réparer :** In `ai.altasystem.store`, write `"status": "draft"` while it is worked on, `"soon"` to announce it before it is ready, or leave it out.

### `chart.soon` {#chart-soon}

A chart announced with `"status": "soon"` has no icon: a library lists it with its name, its sentence and its icon.

**Réparer :** Add a small picture, `assets/icon.png`.

### `chart.texts` {#chart-texts}

A text is missing its English or its French in an extension: what a service is for, the title of a part, a proof or an event.

**Réparer :** Write `{ "en": "…", "fr": "…" }`, or remove an optional text.

### `chart.texts-address` {#chart-texts-address}

A text of the chart speaks to the reader: tu or vous in French (tu, te, t', ton, ta, tes, toi, vous, votre, vos: an error), you or your in English (a warning). The tone belongs to the journey that shows the chart, never to the chart.

**Réparer :** Write it for nobody: "Un agent qui écrit chaque matin", not "qui t'écrit"; "An agent that writes every morning", not "that writes to you". The journey (`alta.onboarding`) says tu or vous in its own words.

### `chart.author` {#chart-author}

The chart needs an author.

**Réparer :** Add `"author": { "name": "…" }`.

### `chart.license` {#chart-license}

The chart needs a license.

**Réparer :** Add `"license"`, e.g. `"MIT"`.

### `chart.price` {#chart-price}

The price is malformed, or the chart carries its amount.

**Réparer :** In `ai.altasystem.store`, write `"price": "paid"`, or leave it out: free by default. The amount lives in the catalog.

### `chart.origin` {#chart-origin}

The origin is unknown.

**Réparer :** Use alta or community.

### `chart.privacy` {#chart-privacy}

`privacy` is not `personal` or `shareable`, or this kind of chart has no privacy.

**Réparer :** In `ai.altasystem.store`, write `"privacy": "shareable"` when it may be published; `personal` is the default. On an agent, team, module, package or skill chart only.

### `chart.privacy-secret` {#chart-privacy-secret}

A shareable chart holds something that looks like a secret (a key, a password, a token), or a file of secrets (`.env`, `.npmrc`, a private key, a key store).

**Réparer :** Remove it: a secret goes in a sign-in, never in a chart or its files. Or keep the chart personal.

### `chart.privacy-token` {#chart-privacy-token}

A shareable chart holds a long token-shaped string (letters and digits mixed, 32 characters or more).

**Réparer :** Remove it, or keep the chart personal (`"privacy": "personal"`).

### `chart.privacy-home-path` {#chart-privacy-home-path}

A shareable chart holds an absolute path in someone's home folder (`/Users/<name>`, `/home/<name>`).

**Réparer :** Write `~/…` instead: it is the home of whoever installs it.

### `chart.privacy-email` {#chart-privacy-email}

A shareable chart holds an e-mail address.

**Réparer :** Remove it, or use an address at example.com (or a .invalid domain) in an example.

### `chart.privacy-keyword` {#chart-privacy-keyword}

A shareable chart holds a word of your private keyword list (`~/.config/alta/privacy-keywords.txt`).

**Réparer :** Remove what is personal from the field or file named, or keep the chart personal. The word itself is never printed.

### `chart.locality` {#chart-locality}

`locality` is not `local`, `local-first` or `cloud`, or a content chart says it (or lists online services).

**Réparer :** Write one of the three words; on a content chart, remove `locality` and `external`: it is local by construction.

### `chart.locality-floor` {#chart-locality-floor}

The chart says it is more local than what it names allows: an executor, a sign-in, a model or a channel reaches the network.

**Réparer :** Say the level the message names, or remove what reaches the network (the message lists each field).

### `chart.locality-local` {#chart-locality-local}

`local`, but a service is used at run time.

**Réparer :** Say `local-first` (when that service is an optional extra, `"required": false`) or `cloud`; or, when it is only a download, write `"phase": ["install"]`.

### `chart.locality-first` {#chart-locality-first}

`local-first`, but a service is required at run time, or nothing uses the network at run time.

**Réparer :** Say `cloud` when it cannot work without that service, or mark the service `"required": false`; say `local` when nothing goes online.

### `chart.locality-cloud` {#chart-locality-cloud}

`cloud`, but no service is required at run time (a warning).

**Réparer :** Say `local-first`, or list the services it cannot work without (`"required"` defaults to true).

### `external.service` {#external-service}

An online service is malformed: its id, name, purpose (English and French), phase or account; an id used twice; more than 24 services.

**Réparer :** Write `{ "id", "name", "purpose": { "en", "fr" }, "hosts", "phase": ["run"] }`, with `account` none, free or paid.

### `external.hosts` {#external-hosts}

A host of a service is not a lower-case host name, or has a port, a path, an IP address, a second wildcard, or a wildcard on a public suffix.

**Réparer :** Write host names only, such as `api.example.com` or `*.example.com` (https is implied), 1 to 16 per service.

### `external.homepage` {#external-homepage}

A service's homepage is not an https address, or carries credentials.

**Réparer :** Write `https://…` with no user name or password in it.

### `external.signin` {#external-signin}

A service names no sign-in of this chart, or a sign-in reaches hosts no service covers.

**Réparer :** Name a sign-in of `signins` in `signin`, or declare a service in phase run with the hosts the message lists.

### `external.undeclared` {#external-undeclared}

Something the chart names reaches the network (a part, a repair, a model, a channel, a skill download) and no service covers its phase and hosts.

**Réparer :** Add a service to `external.services` with the phase and the hosts the message lists (and the same `when`, if it depends on a value).

### `external.data` {#external-data}

A run-time service does not say what leaves the machine, or `data` is malformed.

**Réparer :** Write `data` with prompts, files, messages, contacts, calendar, audio, images, location, identifiers, usage or browsing; `["none"]` alone when nothing of the owner's leaves.

### `external.when` {#external-when}

A service's `when` names an unknown question or an answer that question does not have.

**Réparer :** Name a choice or boolean question of the chart and answers it has.

### `chart.homepage` {#chart-homepage}

`homepage` is not an https address, or carries credentials.

**Réparer :** Write `https://…` with no user name or password in it.

### `chart.keywords` {#chart-keywords}

`keywords` has more than 8 words, a malformed word, or a word twice.

**Réparer :** Write up to 8 lower-case words with dashes, such as `"video"`, `"morning-brief"`.

### `chart.categories` {#chart-categories}

`categories` is empty, has more than 3, a duplicate, or a word outside the list.

**Réparer :** Pick 1 to 3 of assistant, writing, research, media, home, work, developer, system.

### `chart.icon` {#chart-icon}

`assets/icon.png` is larger than 256 KB, or `icon` names something that is not a picture of the chart.

**Réparer :** Put a small picture in `assets/icon.png`; there is no field to write.

### `chart.previews` {#chart-previews}

`previews` is empty or has more than 6 entries, or a preview's file is not a .png or .webp picture (512 KB at most) or an .opus or .mp3 sound (1 MB at most, about 30 seconds) of the chart folder.

**Réparer :** List 1 to 6 previews, each `{ "file": "previews/morning.png", "caption": { "en": …, "fr": … } }` with a file of the folder; never SVG or an address. Add `when` to follow a choice.

### `chart.personalize` {#chart-personalize}

`personalize` names no .md file of the chart, a file that is empty or longer than 4,000 characters, or an agent that is not the chart's or cannot read and write a file; or it is on a bundle or on a chart installed in a project.

**Réparer :** Write `{ "about": "personalize/about.md" }` with a file that says what the chart does by default and what the agent should learn; leave `agent` out for the machine's main agent, or name an agent of the chart whose tools allow fs.read and fs.write.

### `chart.output` {#chart-output}

`output` has an unknown key or a missing part, a section of an unknown block type, a list that names a section or a rendering it does not have, a limit out of bounds, a theme that loads something from outside; or an automation's `edition` is not one of its editions, or runs with an agent that cannot write a file and run a command.

**Réparer :** Start from `{ "renderings": ["message"], "sections": { "news": { "type": "list", "title": { "en": "News", "fr": "Actualités" } } }, "editions": { "daily": { "title": { "en": "Digest", "fr": "Sélection" }, "sections": ["news"] } } }`, and add `page` for a PDF. The message names the field.

### `chart.changes` {#chart-changes}

`changes` is missing its English or its French.

**Réparer :** Write what changed in this version as `{ "en": "…", "fr": "…" }`.

### `chart.license-spdx` {#chart-license-spdx}

`license` is not an SPDX identifier or expression (a warning).

**Réparer :** Write an SPDX identifier such as `MIT` or `Apache-2.0`, an expression such as `MIT OR Apache-2.0`, or `LicenseRef-<name>` for your own terms.

### `chart.path` {#chart-path}

A path is absolute, has `..`, leaves the folder, or names a file the folder does not have.

**Réparer :** Write a relative path with `/`, inside the chart folder.

### `chart.size` {#chart-size}

A file or the whole chart is too large.

**Réparer :** Keep chart.json and each text file under 256 KB, the folder under 20 MB.

### `chart.no-template` {#chart-no-template}

An extension holds a template mark (double braces, a dollar brace or an angle percent): marks are for instructions and prompts only.

**Réparer :** Use an answer by writing `"$<question>"` as the whole string of the field.

### `chart.render-name` {#chart-render-name}

An agent file holds a render mark (a name between double braces) that is not a render name.

**Réparer :** Use `{{owner}}`, `{{language}}`, `{{timezone}}` or `{{answers.<question>}}`. A chart with the extension `ai.altasystem.engine` may also use home, space, space_title, project, project_title, project_path, agents, engine, os_repo, model_primary, template_ref, telegram_group and telegram_topic.

### `chart.render-engine` {#chart-render-engine}

An agent file of a community chart holds an engine render mark (agents, engine, os_repo, model_primary, template_ref, telegram_group, telegram_topic): only a machine the engine set up gives it a value, elsewhere the mark stays as written (a warning).

**Réparer :** Use the marks every machine fills (owner, language, timezone), or write the text without the mark.

### `chart.render-skill` {#chart-render-skill}

A skill file of the chart holds a render mark (owner_display, language…): a skill is copied as it is, so the mark reaches the agent as written (a warning).

**Réparer :** Write the words instead of the mark, such as "the owner"; a mark is replaced only in the instructions of an agent and in a prompt.

### `chart.value-kind` {#chart-value-kind}

A question has an unknown kind, is a secret, or is malformed.

**Réparer :** Use text, choice, time, number or boolean as the `type` of the question; `email` and `path` are the `kind` of the question in the extension `ai.altasystem.engine`. A secret is asked by the plugin that needs it (`asks`).

### `chart.value-secret` {#chart-value-secret}

A value's default looks like a secret.

**Réparer :** Remove the default: a value is never a secret.

### `chart.value-from` {#chart-value-from}

`from` names an unknown key, or a question the chart does not have.

**Réparer :** Use `values.<id>` (another text value of the chart), `answers.<key>` (slug, language, timezone, display_name, channel, embeddings, default_model) or `owner.<key>` (slug, display_name, language, timezone, mind, channel).

### `chart.value-suggest` {#chart-value-suggest}

`suggest` names an unknown source, or is on a value that is not a text or has a default.

**Réparer :** Use `computer.first_name`, `computer.full_name`, `answers.<key>` or `owner.<key>` on a text value without `default`; to answer with no question, use `from`.

### `chart.value-ideas` {#chart-value-ideas}

`ideas` names something this machine cannot list, or is on a value that is not a text.

**Réparer :** Write `"ideas": { "folders": "remarkable" }` (or `ipad`), or `"$<id>"`, a choice value of the chart whose choices name a tablet; or `{ "agents": true }`.

### `chart.need-kind` {#chart-need-kind}

A need has no kind the engine knows, a kind that contradicts its id, or a reference names a need of another kind (in a proof: `"need:<id>"` as a check argument that does not take every provider of that need, such as `model { mind: "need:channel" }`); a warning when `kind` repeats what the id already says.

**Réparer :** Name the need after its kind: `model` and `channel` in the core; `browser`, `embeddings`, `rerank`, `database`, `speech` or `transcription` in the extension `ai.altasystem.engine`; `model-deep`, `channel-alerts` for a second one. In a proof, the engine calls a model a mind: `{ "type": "model", "mind": "need:mind" }`.

### `chart.need-accept` {#chart-need-accept}

`accept` or `prefer` names a provider that is not of the need's kind.

**Réparer :** Use providers of the closed list: a model claude, codex, gemini, antigravity, local; a channel telegram, whatsapp, slack, discord, inbox; a browser agent-chrome, vm-chromium, owner-chrome; embeddings ollama, openai, voyage; a ranking memory-order, voyage-rerank; a database postgres-own, postgres-existing; speech qwen3-tts, openai-speech, elevenlabs-speech; transcription whisper, openai-transcription.

### `chart.need-feature` {#chart-need-feature}

`features` names something no provider of that kind can offer.

**Réparer :** Use a model's tools, vision, long-context, json; a channel's push, reply, files, voice, buttons; a browser's downloads, uploads, headful; a database's vector. Embeddings, a ranking, speech and transcription have no feature in this version.

### `chart.need-sites` {#chart-need-sites}

A browser need's `sites` are not host names (a wildcard, a scheme, a path, an address), are more than 8, repeat one, or `sites` is on a need that is not a browser; a warning when a browser need lists no site.

**Réparer :** Write `"sites": ["mail.google.com"]`: the host names where the agent must be signed in, one per site, in lower case.

### `chart.need-pin` {#chart-need-pin}

`model` is on a channel, is not provider/model of a known provider (anthropic, openai, google, ollama), or comes with `accept`.

**Réparer :** In `needs.model` of the extension `ai.altasystem.engine`, pin a model with `"model": "anthropic/<model>"` alone, or list providers with `accept`, not both.

### `chart.need-tier` {#chart-need-tier}

`strength` is on a need that is not a model, is not one of light, mid, strong, strongest, or comes with a pinned `model`.

**Réparer :** Write `"model-reviewer": { "strength": "strong" }`; with a pinned `model`, leave `strength` out (or remove `model` to let the owner pick the provider).

### `chart.need-unreachable` {#chart-need-unreachable}

No provider has everything the need asks (an error); or none fits a reference machine the chart supports (a warning).

**Réparer :** Ask for less (fewer features, a wider accept), or support a bigger machine.

### `chart.need-from` {#chart-need-from}

A need asked by a value (`from`) names no choice value of the chart, has an answer that is neither `none` nor a provider of its kind with its `features`, is a mind, a browser or a database, or also says how to pick a provider (`accept`, `prefer`, `default`, `reuse`, `optional`).

**Réparer :** Write `"channel": { "from": "$audio-channel" }`, where each choice of `audio-channel` is `none` or a provider (`telegram`, `slack`), and leave the other keys out: the choices are the list.

### `chart.need-instead` {#chart-need-instead}

(warning) A choice picks a provider (claude, codex, local; telegram, none), or is prefilled from `answers.default_model` or `answers.channel`: it replays a need by hand.

**Réparer :** Write `"needs": { "model": {} }` or `{ "channel": {} }` and drop the question; to ask in the words of the chart, keep it and name it in the need, in the extension `ai.altasystem.engine`: `"channel": { "from": "$<question>" }`.

### `chart.need-default` {#chart-need-default}

(warning) A need writes a default: `reuse: "owner"` or `optional: false`.

**Réparer :** Leave the default out: `{}` already means any provider, the owner's own choice.

### `chart.need-apart` {#chart-need-apart}

A need's `apart` names no other need of the chart, a need of another kind, a need itself kept apart, or an optional need while this one is not.

**Réparer :** Name the need this one must not share a provider with, of the same kind and always there: `"model-second": { "optional": true, "apart": "model" }` in `extensions["ai.altasystem.engine"].needs`.

### `chart.need-default-provider` {#chart-need-default-provider}

A need's `default` is not one of its candidates (a provider of its kind, inside `accept`), or comes with `model`.

**Réparer :** Write a provider id of the need's kind that `accept` allows, such as `"embeddings": { "default": "ollama" }`; with a pinned `model`, leave `default` out.

### `chart.value-default` {#chart-value-default}

A default does not fit its own kind, pattern or bounds.

**Réparer :** Write a default the owner could have typed.

### `chart.ref-unknown` {#chart-ref-unknown}

`$name` is not a question of the chart, or `need:<id>` is not one of its needs.

**Réparer :** Add the question to `questions` or the need to `needs`, or fix the name.

### `chart.ref-kind` {#chart-ref-kind}

The type of the question does not fit the argument it feeds.

**Réparer :** Use a question of the type the executor takes (a choice inside its list for a closed list).

### `chart.when` {#chart-when}

`when` names an unknown question or an answer it does not have, or a need and a provider not of its kind, or a question asked for the answer of one that has a `when` itself.

**Réparer :** In the core, write `"when": { "<question>": "<answer>" }`. In an extension, write `"when": { "value": "<question>", "is": [ "<answer>" ] }`, or `"when": { "need": "mind", "is": [ "local" ] }`.

### `chart.range` {#chart-range}

A version range is not in the grammar.

**Réparer :** Write `">=0.1.0 <1.0.0"`, `"^1.2.0"` or `"~1.2.0"` (no `||`, `*` or `x`).

### `chart.requires-cycle` {#chart-requires-cycle}

Charts require each other, or a chart requires itself.

**Réparer :** Remove one of the requirements.

### `chart.capabilities` {#chart-capabilities}

The rights a chart asks of the server hold forge, pay or projects.

**Réparer :** Remove the step the message names: no chart may ask for them.

### `chart.tool` {#chart-tool}

`tools` or `deny` names a tool that is not an Alta tool (a runtime's own name, such as `read` or `exec`), or names a knowledge tool or `thread.open` or `thread.read` by its MCP name (`mcp.alta.knowledge_read`, `mcp.alta.thread_open`).

**Réparer :** Write a tool of the core (`fs.read`, `fs.write`, `shell.run`, `web.browse`, `channel.send`, `agent.send`, `mcp.<server>.<tool>`…), or, in `agents.<agent>.tools` of the extension `ai.altasystem.engine`, another Alta tool: `knowledge.read`, `thread.open`… (alta-runtime §6). The message names the one to write.

### `chart.tools-floor` {#chart-tools-floor}

A community agent is allowed a tool of the floor list.

**Réparer :** Remove the tools of the floor (`shell.session`, `agent.spawn`, `runtime.admin`, `devices.use`, `secrets.use`, `computer.use`, `phone.see`, `phone.act`) from its tools.

### `chart.exec-alta` {#chart-exec-alta}

An exec allowlist outside Alta's own charts, or a program outside the agent's folder.

**Réparer :** Remove `exec`: an agent of any other chart runs commands with `shell.run`, when its owner lets it.

### `chart.signin-use` {#chart-signin-use}

A sign-in does not use a connection executor.

**Réparer :** Use signin.cli, setup.other-signin, channel.connect, channel.pair-approve, connector.connect, tablet.pair or flow.secret.

### `chart.signin-secret` {#chart-signin-secret}

A sign-in writes a secret argument.

**Réparer :** Remove it: the generated step asks the secret in a password field.

### `chart.signin-hosted` {#chart-signin-hosted}

A required sign-in cannot be done hosted, though the chart says it works hosted.

**Réparer :** Pick a flow without a terminal or a screen (link-code, device-code), make it optional, or say `"hosted": "limited"` in `support`.

### `chart.agent` {#chart-agent}

An agent lacks its instructions, or names a missing file.

**Réparer :** Write `"instructions": "AGENTS.md"`, the path of a file of the chart, or a list of paths.

### `chart.skill-unlisted` {#chart-skill-unlisted}

A skill of the chart is given to no agent.

**Réparer :** Give its plugin to the agent that uses it: `"agents": { "writer": { "plugins": ["tone"], … } }`, or leave `plugins` out to give every plugin.

### `chart.main-kind` {#chart-main-kind}

`main` on a chart that is not of kind `system`, or a system chart with a part of its own with the id `main`.

**Réparer :** Only a system chart describes the runtime's own main agent (an agent or team chart declares its agents in `agents`); the part id `main` is the one `main` generates: choose another id.

### `chart.main-name` {#chart-main-name}

`main` is not `{ "name": … }`, or its `name` is neither a Text with English nor a reference to one text value.

**Réparer :** Write `"main": { "name": "$name" }` with a question `name` of type `text`.

### `chart.main-role` {#chart-main-role}

`main.roles` is not one entry `{ "default": "<role>" }`: another space is named, or the role is not a word (or is `member`).

**Réparer :** Write `"main": { "name": "$name", "roles": { "default": "lead" } }`: the main agent holds that role in the space default.

### `chart.mcp` {#chart-mcp}

An MCP server of a plugin is malformed: its id, where it comes from (an npm or PyPI package at an exact version, an https address), its arguments, variables or headers; or a chart of a kind that installs none has one.

**Réparer :** Fix `mcp.json` in the plugin, in the format of Agent Plugins, and give the version of its package in the chart: `"plugins": { "linear": { "versions": { "npm:@scope/linear-mcp": "1.2.0" } } }`.

### `chart.mcp-alta` {#chart-mcp-alta}

An MCP server names Alta's own (`from: { alta }`, or the id `alta`), which no chart declares: the engine registers it for each instance whose agents allow its tools; or a server id starts with `alta-`, or an agent names `mcp.alta-<…>.<tool>` (the runtime name of an instance's Alta server).

**Réparer :** Remove the server and allow `mcp.alta.<tool>` (or the Alta tool) on the agent: the generated part `alta` connects the instance's own server. Any other server takes an id of its own.

### `chart.mcp-secret` {#chart-mcp-secret}

An MCP server holds a secret written as it is, in its arguments, its address or a variable.

**Réparer :** Write `${LINEAR_API_KEY}` in the `mcp.json` of the plugin, and ask for it in the chart: `"asks": { "LINEAR_API_KEY": { "label": "A Linear API key", "secret": true } }`. It goes to the secret store, never in a file.

### `chart.mcp-tool` {#chart-mcp-tool}

An agent names `mcp.<server>.<tool>` with a server no plugin of this chart brings (a warning: the owner would register it by hand), or a tool its server does not list (an error).

**Réparer :** Add the plugin that brings the server (or require the chart that does), and name only the tools it has.

### `chart.plugin` {#chart-plugin}

A plugin of `plugins` is malformed: its name, its files (`plugins/<name>/`, missing or not an Agent Plugin), what it asks, or an agent that names a plugin the chart does not have, or a plugin no agent gets.

**Réparer :** Put the plugin's files, unchanged, in `plugins/<name>/`, with its `plugin.json`; every agent gets it, or the agents that list it in their `plugins`.

### `chart.plugin-from` {#chart-plugin-from}

Where a plugin comes from (`plugins.<name>.from`) is not an https address, a whole commit and the digest of its files, or its files are not those of the digest.

**Réparer :** Write `"from": { "git": "https://…", "commit": "<40 characters>", "sha256": "<alta.tree/1 digest>" }`, and copy the plugin again without changing it.

### `chart.plugin-version` {#chart-plugin-version}

A plugin runs a package without saying its version, or `versions` names a package it does not run or a version that is not exact.

**Réparer :** Write the version in the chart: `"versions": { "npm:@scope/server": "1.2.0" }`.

### `chart.plugin-refused` {#chart-plugin-refused}

A plugin brings a program of its own (a script in a skill, a file or a command as a server) and its publisher is not verified, or gives nothing Alta can take.

**Réparer :** Use a plugin whose skills are text and whose servers are online or published packages (npm, PyPI), or have its publisher verified.

### `chart.plugin-left` {#chart-plugin-left}

A part of a plugin is left out: Alta does not take it, or it is malformed (a warning).

**Réparer :** Nothing to do when the rest is enough; else tell the plugin's author.

### `chart.flows` {#chart-flows}

A flow the chart ships is malformed: its folder is not `flows/<flow id>`, its `flow.json` is missing or not valid, it names another chart, no part `flow.add` adds it, it names an event of the chart that `events` does not declare, or an agent step needs a tool its agent's `permissions.tools` refuses.

**Réparer :** In the extension `ai.altasystem.engine`, list the folder in `flows`, keep a valid `flow.json` in it, add a part `{ "do": "flow.add", "args": { "flow": "<flow id>" }, "last": true }`, and give each agent the tools its steps need.

### `chart.flow-secret` {#chart-flow-secret}

A flow the chart ships needs a secret no sign-in of the chart asks, or that sign-in is not proven by the check `flow-secret`: the owner would find it out at the flow's first run.

**Réparer :** Add to `signins`: `"mailbox": { "use": "flow.secret", "args": { "name": "SMTP_PASSWORD", "label": "Email (SMTP)" }, "proof": { "type": "flow-secret", "name": "SMTP_PASSWORD" }, "why": { "en": "…", "fr": "…" } }`.

### `chart.owner-channel` {#chart-owner-channel}

An agent of a space chart that gives roles (`space.roles`) and that does not hold `lead` (a member) may write to the owner on a channel (`channel.send`, a `channel`, `permissions.channels`), outside the budget of messages about decisions (a warning).

**Réparer :** Let the lead speak to the owner; ask the owner through a flow's human step.

### `chart.events` {#chart-events}

An event the chart declares is malformed: its name, a name used twice, or a fact that is not a short word.

**Réparer :** Write `"events": [{ "name": "order.paid", "title": { "en": "An order was paid", "fr": "Une commande a été payée" }, "needs": ["order"], "may": ["total"] }]`.

### `chart.knowledge` {#chart-knowledge}

`knowledge` is malformed: an id, a block or a kind twice, a `scope`, a `max` or a `fresh` out of range, a text without English or French, a block in both `blocks` and `reads`, or `reads` naming a chart block.

**Réparer :** Write `"knowledge": { "blocks": [{ "id": "offer", "scope": "space", "title": { "en": "What is sold", "fr": "Ce qui est vendu" } }] }`.

### `chart.knowledge-kind` {#chart-knowledge-kind}

A chart of a kind that has no agents (content, runtime), or one installed once per machine rather than per space, declares `knowledge`.

**Réparer :** Take `knowledge` away, or make the chart one installed per space (an agent or a team chart).

### `chart.knowledge-tool` {#chart-knowledge-tool}

An agent allows a knowledge tool and the chart declares no `knowledge`, `knowledge.propose` and the chart declares no block, or `knowledge.write` and it declares no kind.

**Réparer :** Declare the blocks or kinds, or take the tool away; name `knowledge.read`, never the server.

### `chart.knowledge-unused` {#chart-knowledge-unused}

(warning) `knowledge` is declared and no agent allows a knowledge tool.

**Réparer :** Allow `knowledge.read` to the agents that use it.

### `chart.automation` {#chart-automation}

An automation has a bad key, schedule or prompt, or names an agent the chart does not have.

**Réparer :** Write `"<id>": { "schedule": { "daily": "09:00" }, "prompt": "…" }`, with `agent` when the chart has several; the prompt is 16000 characters at most.

### `chart.automation-enabled` {#chart-automation-enabled}

An automation asks to be created on.

**Réparer :** Remove `enabled`: the step worked out for the automation turns it on.

### `chart.trigger-alta` {#chart-trigger-alta}

A runtime's trigger file (`x-<runtime>.trigger`) outside Alta's own charts.

**Réparer :** Use a `daily`, `every` or `cron` schedule.

### `service.owner` {#service-owner}

A service, label or port is owned twice, or `uses` names a service nothing owns.

**Réparer :** One chart owns a service; another writes `"uses": ["service:<id>"]`.

### `chart.hook` {#chart-hook}

A hook point has an unknown kind, or no doc.

**Réparer :** Give `kind` (value, section, record, addendum, extend), `contract: 1` and `doc`.

### `chart.scripts-alta` {#chart-scripts-alta}

Scripts that are run, outside Alta's own charts.

**Réparer :** Compose executors over data (agent files, skills, automations); a community chart ships no script.

### `chart.data-only` {#chart-data-only}

A content chart has parts, agents, sign-ins, needs or another section that acts on the machine, asks for a capability, or has a package other than data.

**Réparer :** Keep its data in the extension of its app, with `"kind": "content"` in `ai.altasystem.engine`, and nothing else.

### `chart.bundle` {#chart-bundle}

A bundle chart lists fewer than 2 or more than 12 charts, lists one twice or only optional ones, has a section of its own (parts, agents, needs, values, proofs...), asks for a capability, or lists a chart of a kind a bundle cannot hold (system, runtime, package, bundle) or of a space scope in a bundle of the machine scope.

**Réparer :** Keep only `requires.charts` (2 to 12 published charts of kind agent, team, module, skill or content) in `ai.altasystem.engine`; its proofs are generated, one per member.

### `chart.bundle-roles` {#chart-bundle-roles}

Two members of a bundle give the same role in the space (one would be refused at its install, RoleTaken), or (a warning) a member requires a role a member listed after it gives.

**Réparer :** Keep one member per role; list the member that gives a role (the lead first) before those that require it.

### `chart.extension` {#chart-extension}

`extensions` is not an object of names, a name is not dotted lower-case words, a value is not a JSON object or is larger than 128 KB, or there are more than 8.

**Réparer :** Write `"extensions": { "com.example.name": { … } }`, a domain its author owns, written backwards.

### `chart.extension-unknown` {#chart-extension-unknown}

No app this reader knows reads one of the chart's extensions (a warning): it is left out, and the chart installs without it.

**Réparer :** Nothing to do if the extension is for an app this machine does not run; else check the app id's spelling.

### `chart.part-id` {#chart-part-id}

A part id is missing or used twice.

**Réparer :** Give each part a unique lower-case id.

### `chart.part-executor` {#chart-part-executor}

A part runs an executor that is not in the closed list.

**Réparer :** Use an executor of the closed list in `do`.

### `chart.part-os` {#chart-part-os}

The executor runs on none of the listed systems (on some only: a warning, the part is left out on the others; none for an optional sign-in), or not hosted where the chart says ok.

**Réparer :** Restrict `support`, give the part `"host": "local"`, or use an executor that runs there.

### `chart.part-host` {#chart-part-host}

A part's `host` is not a host condition, or excludes every host the chart supports.

**Réparer :** Write `"host": "local"` (or hosted, hosted-free, hosted-paid on a chart that runs hosted), or leave it out.

### `chart.part-args` {#chart-part-args}

Arguments the executor refuses.

**Réparer :** Give the arguments the executor takes, of the right kind.

### `chart.part-secret` {#chart-part-secret}

A part writes a secret argument.

**Réparer :** Remove it: the generated step asks it in a password field.

### `chart.part-requires` {#chart-part-requires}

`requires` names an unknown part or sign-in.

**Réparer :** Name parts of this chart (`agent-<agent>` and `auto-<automation>` are those worked out), and sign-ins as `"signin:<id>"`.

### `chart.part-cycle` {#chart-part-cycle}

Parts require each other.

**Réparer :** Remove one of the requirements.

### `chart.part-proof` {#chart-part-proof}

A part that writes has no proof.

**Réparer :** Add a read-only check to `proof`: the run alone never proves it.

### `chart.part-inputs` {#chart-part-inputs}

An `inputs` entry of a part's `part` proof is not the need its argument of the same name passes, or `inputs` is written outside a part's own proof.

**Réparer :** Write each input under the name of the part's argument, with that argument's value: `"args": { "channel": "need:channel" }` → `"inputs": { "channel": "need:channel" }`.

### `chart.part-inputs-missing` {#chart-part-inputs-missing}

A part is applied with a need (`"need:<id>"` in its `args`) that its `part` proof does not list in `inputs`: a new provider would not make it run again.

**Réparer :** Add the need to the proof: `{ "type": "part", "id": "agents", "inputs": { "channel": "need:channel" } }`.

### `chart.part-inputs-unused` {#chart-part-inputs-unused}

An `inputs` entry of a part's `part` proof names a need that no argument of the part passes.

**Réparer :** Remove the entry, or pass the need in the part's `args` under that name.

### `chart.part-undo` {#chart-part-undo}

`undo` promises more than the executor can undo.

**Réparer :** Use the executor's own undo, or none.

### `chart.groups` {#chart-groups}

The `groups` of a chart are malformed: an id used twice or by a value, no title, a value that is not one of the chart or is in two groups, `ask` with `advanced`.

**Réparer :** Write `{ "id": "content", "title": { "en": …, "fr": … }, "values": [ … ], "ask": true }`, each value in one group, the switch before what it turns on.

### `chart.part-downloads` {#chart-part-downloads}

A part's `downloads` that is not a list of files under `~/`.

**Réparer :** Write the files that are there once the download is whole, such as `["~/.local/share/alta/models/x/config.json"]`, or leave it out.

### `chart.part-repair` {#chart-part-repair}

A part's `repair` that is not `"ask"`: a part may be more careful than the machine's repair policy, never less.

**Réparer :** Write `"repair": "ask"`, or remove it (the machine's policy applies).

### `chart.proof-ready` {#chart-proof-ready}

Nothing says that an agent, a team or a module works: no agent, no automation and no `proofs.ready`.

**Réparer :** Add to `proofs.ready`, in the extension `ai.altasystem.engine`, the checks that say it works once, end to end.

### `chart.proof-check` {#chart-proof-check}

A proof is not a check of the closed list, or a check that reads an app instead of the machine.

**Réparer :** Use a read-only check type, e.g. `{ "type": "bin", "name": "ffmpeg" }`; several that must all hold go in `all { of }`.

### `chart.alive-every` {#chart-alive-every}

An alive period under 5 minutes, a bad duration, or a bad grace.

**Réparer :** Write `"every": "15m"` (5m at least) and a grace from 1 to 20.

### `chart.alive-part` {#chart-alive-part}

An alive proof's `part` names no part of the chart (an alive proof with repairs, no `part`, that is not a need's proof: a warning, a failure has no step to offer).

**Réparer :** Name the part the proof watches: `"part": "<part id>"`.

### `chart.alive-cost` {#chart-alive-cost}

An alive check of a type that is not cheap.

**Réparer :** Use a check that costs nothing: no model call, no network beyond 127.0.0.1.

### `chart.resources-unreachable` {#chart-resources-unreachable}

No reference machine the chart supports can meet its resources.

**Réparer :** Lower `resources`, or support another system.

### `repair.kind` {#repair-kind}

Unknown repair kind, or a malformed repair.

**Réparer :** Use a kind of the closed list: service.restart, model.pull, runtime.recover, instructions.restore, runtime.link, runtime.rollback, runtime.settings, disk.clean, automations.follow, signin.refresh, channel.reconnect, automation.rerun, part.reapply, signin.again, channel.pair.

### `repair.target` {#repair-target}

The repair's target is not declared by this chart.

**Réparer :** Name a service, model, automation, tool, channel, sign-in or part this chart declares.

### `repair.owner` {#repair-owner}

A restart of a service the chart only uses.

**Réparer :** Only the owner chart restarts a service.

### `repair.args` {#repair-args}

A repair holds a value reference, a secret, or an argument its kind does not take.

**Réparer :** Write literals only, the arguments of the kind.

### `repair.proof` {#repair-proof}

An alive proof names a repair the chart does not have.

**Réparer :** Declare the repair in `repairs`, or fix the id.

### `repair.class` {#repair-class}

In the tables in code: a repair kind without a class, a `safe` kind whose executor is not marked `repair: "auto"`, needs a secret, pays, widens or removes, or a granted kind that is not `safe`.

**Réparer :** Give the kind the class `person`.

### `catalog.schema` {#catalog-schema}

A catalog must say `alta.catalog/0.2`.

**Réparer :** Write `"schema": "alta.catalog/0.2"`.

### `catalog.date` {#catalog-date}

`generatedAt` is malformed.

**Réparer :** Write an ISO date and time.

### `catalog.charts` {#catalog-charts}

The catalog needs a `charts` list.

**Réparer :** Add `"charts": [ … ]`.

### `catalog.signature` {#catalog-signature}

A remote catalog must be signed.

**Réparer :** Add `signature`.

### `catalog.entry-id` {#catalog-entry-id}

An entry id is malformed or listed twice.

**Réparer :** Give each entry a unique chart id.

### `catalog.entry-version` {#catalog-entry-version}

An entry version is not semver.

**Réparer :** Write a version such as `"1.0.0"`.

### `catalog.entry-kind` {#catalog-entry-kind}

An entry kind is unknown.

**Réparer :** Use the kind of the chart.

### `catalog.entry-sha256` {#catalog-entry-sha256}

An entry digest is malformed.

**Réparer :** Write the 64-character tree digest printed by `alta package`.

### `catalog.entry-path` {#catalog-entry-path}

An entry path is not the relative path of a chart folder.

**Réparer :** Write the folder of the chart, relative to the catalog, without `..` and without `chart.json`.

### `catalog.entry-amount` {#catalog-entry-amount}

A paid entry needs an amount and a currency; a free one has none.

**Réparer :** Give `amount` and `currency` for a paid chart only.

### `catalog.entry-price` {#catalog-entry-price}

An entry price is malformed.

**Réparer :** Write free or paid.

### `catalog.entry-default` {#catalog-entry-default}

`default` is malformed, or a community chart is installed by default.

**Réparer :** Write true or false; a community chart is never installed by default.

### `catalog.entry-source` {#catalog-entry-source}

A community entry has no pinned source, or its source is malformed.

**Réparer :** Give `source` with the https repository, the full commit and the tree digest.

### `catalog.entry-shape` {#catalog-entry-shape}

An entry is malformed.

**Réparer :** Compare it with the catalog example.

### `license.schema` {#license-schema}

A license must say `alta.license/0.2`.

**Réparer :** Write `"schema": "alta.license/0.2"`.

### `license.chart` {#license-chart}

The license names no chart, or a malformed one.

**Réparer :** Write the chart id.

### `license.version` {#license-version}

The license version is malformed.

**Réparer :** Write the major version it covers.

### `license.holder` {#license-holder}

The license has no holder.

**Réparer :** Write the holder.

### `license.issuedAt` {#license-issuedat}

The issue date is malformed.

**Réparer :** Write an ISO date and time.

### `license.signature` {#license-signature}

The license is not signed.

**Réparer :** Licenses are signed by the store; do not write them by hand.

### `license.match` {#license-match}

The license is for another chart or another major version.

**Réparer :** Use the license of this chart and version.

### `index.schema` {#index-schema}

An index must say `alta.index/0.1`.

**Réparer :** Write `"schema": "alta.index/0.1"`; `alta repo index` writes it for you.

### `index.date` {#index-date}

`generatedAt` is not an ISO date.

**Réparer :** Write an ISO date and time, or build the index again with `alta repo index`.

### `index.repo` {#index-repo}

The `repo` block is missing or malformed: id, title in English and French, https url and report address, tier official or community.

**Réparer :** Fix `repo.json` of the charts repository and build the index again.

### `index.publisher` {#index-publisher}

A publisher is malformed: its id, name, url or tier (an official publisher only in an official repository).

**Réparer :** Fix `publishers/<id>.json`; its id is its file name.

### `index.publisher-key` {#index-publisher-key}

A publisher key is not `{ id, alg: "ed25519", public: base64 }`, or its `revoked` date is malformed.

**Réparer :** Write the public key in base64 as `alta repo sign` and `alta verify` read it; `revoked` is an ISO date.

### `index.charts` {#index-charts}

The index has no `charts` object.

**Réparer :** Build the index with `alta repo index`; an empty repository has `"charts": {}`.

### `index.chart` {#index-chart}

A chart entry is malformed: its id, kind, title and summary in English and French, its lists of words, `replacedBy`, or it has no versions.

**Réparer :** Fix the chart's `chart.json` (it must pass `alta lint`) and build the index again.

### `index.chart-publisher` {#index-chart-publisher}

A chart names a publisher the index does not list.

**Réparer :** Add `publishers/<id>.json`, or set the chart's `publisher.id` to a listed publisher.

### `index.version` {#index-version}

A version is not semver, is listed twice, is out of order (newest first), has no `created` date, or a later version has no `changes` in English and French.

**Réparer :** Give each version a unique semver and `changes` (en and fr); keep older versions with `--previous`.

### `index.digest` {#index-digest}

A version's `digest` is not a 64-character sha256.

**Réparer :** Write the tree digest `alta package` prints; `alta repo index` computes it.

### `index.archive` {#index-archive}

A version's archive is malformed: its https url, its 64-character sha256, its size in bytes.

**Réparer :** Build the archives with `alta repo index --archives <https address>`.

### `index.source` {#index-source}

A version's source is missing or malformed: https git address, full 40-character commit, ref, relative path.

**Réparer :** Pin the source on a full commit, in `repo.json` or `sources/<id>.json`.

### `index.price` {#index-price}

The price is malformed, or a community repository lists a paid chart (paid charts are not open yet).

**Réparer :** Write `"price": "free"`; a paid version needs `pricing` and an official repository.

### `index.locality` {#index-locality}

`locality`, `localityRange` or `localityCheck` has a value outside its closed list.

**Réparer :** Build the index with `alta repo index`: it recomputes them from the chart.

### `index.services` {#index-services}

A service of a version is malformed: id and name, host names, phase install or run, required true or false, account none, free or paid.

**Réparer :** Fix `external.services` in the chart (it must pass `alta lint`) and build the index again.

### `index.risk` {#index-risk}

`risk` is not low, medium or high.

**Réparer :** Build the index with `alta repo index`: the risk is computed from the chart, never written by hand.

### `index.plugin` {#index-plugin}

`plugin` is not `{ skills, servers, left: [{ what, name, msg }] }`, or is on a chart that is not a skill chart.

**Réparer :** Build the index with `alta repo index`: it reads the plugin's files.

### `index.audit` {#index-audit}

A version's `audit.status` is outside its closed list, or `audit.at` is not an ISO date.

**Réparer :** Set the review result in `moderation.json`: pass, review, warn, malicious, pending or error.

### `index.attestations` {#index-attestations}

An attestation is not `{ type: publish, review or provenance, url: https }`.

**Réparer :** List the attestations `alta attest` wrote, by their https address.

### `index.withdrawn` {#index-withdrawn}

`withdrawn` is not `{ at: ISO date, reason: en and fr }`.

**Réparer :** Withdraw a version in `moderation.json` with the date and the reason in English and French.

### `index.version-shape` {#index-version-shape}

A version is malformed: its license, capabilities or support (copied from the chart).

**Réparer :** Build the index again with `alta repo index` from a chart that passes `alta lint`.

### `repos.schema` {#repos-schema}

A repositories file must say `alta.repos/0.1`.

**Réparer :** Let `alta repo add` write `~/.config/alta/repos.json`; do not edit it by hand.

### `repos.list` {#repos-list}

The repositories file has no `repos` list.

**Réparer :** Write `"repos": []`, or add a repository with `alta repo add`.

### `repos.entry` {#repos-entry}

A repository is malformed: its name (reserved, taken, malformed), its `added` date, `unsigned`, or a key it does not take.

**Réparer :** Remove it with `alta repo remove <name>` and add it again with `alta repo add`.

### `repos.url` {#repos-url}

A repository address is not https, or carries a user name or password.

**Réparer :** Give the https address of its `index.json`, without credentials.

### `repos.key` {#repos-key}

A repository key is not `{ alg: "ed25519", public: the 32-byte key in base64 }`.

**Réparer :** Add it again with `alta repo add <name> <url> --key <public key file>`.

### `attest.envelope` {#attest-envelope}

The attestation is not a DSSE envelope: its payloadType, payload or signatures are missing or malformed.

**Réparer :** Write it again with `alta attest`; never edit an attestation by hand.

### `attest.statement` {#attest-statement}

The payload is not an in-toto Statement v1 with a subject, a known predicateType and a predicate.

**Réparer :** Write it again with `alta attest` (or `alta repo sign` for an index).

### `attest.subject` {#attest-subject}

The attestation is about another chart, another version or of another type.

**Réparer :** Give the attestation of this chart and version (`<id>-<version>.publish.intoto.json`), or the right `--attestation`.

### `attest.digest` {#attest-digest}

The files' tree digest is not the one the attestation signed: a file changed, or was added or removed.

**Réparer :** Get the chart again from its source; if you are its publisher, run `alta attest` again on the files you publish.

### `attest.key` {#attest-key}

There is no key to check the signature against.

**Réparer :** Give `--key <public key file>`, or `--repo <name>` of a repository whose index lists its publisher's keys.

### `attest.signature` {#attest-signature}

No trusted key verifies the signature.

**Réparer :** Check that you have the publisher's current public key; a chart signed by someone else is not theirs.

### `attest.revoked` {#attest-revoked}

The signature was made by a key its publisher revoked.

**Réparer :** Ask the publisher for a version signed with their current key; do not install it meanwhile.

### `chart.runtime` {#chart-runtime}

`runtime` on a kind other than `runtime`, missing on a runtime chart, or a runtime id that is not in the registry.

**Réparer :** Name a runtime of the registry (`alta runtime list`); only a runtime chart writes `runtime`, other charts write `needs.runtime`.

### `chart.need-runtime` {#chart-need-runtime}

`needs.runtime` has a key other than accept, prefer, why and reuse, or the chart has no agent.

**Réparer :** Write `"needs": { "runtime": { "accept": ["<id>"] } }` on a chart with agents only.

### `chart.runtime-extension` {#chart-runtime-extension}

An `x-<id>` block of an unknown runtime, or an automation only that block starts, not optional, in a chart that accepts other runtimes.

**Réparer :** Add `"optional": true`, give it a `schedule`, or accept only that runtime in `needs.runtime.accept`.

### `runtime.schema` {#runtime-schema}

A runtime manifest must say `alta.runtime/0.1`, with a title in English and French and `local` true or false.

**Réparer :** Write `"schema": "alta.runtime/0.1"` and the fields of the manifest.

### `runtime.id` {#runtime-id}

The manifest id is malformed, or `chart` is not `runtime-<id>`.

**Réparer :** Use 2 to 32 lower-case letters, digits and dashes, and `"chart": "runtime-<id>"`.

### `runtime.version` {#runtime-version}

`adapter` is not semver, or `runtime` is not a version range.

**Réparer :** Write `"adapter": "0.1.0"` and a range such as `">=1.2.0"`.

### `runtime.hosts` {#runtime-hosts}

`hosts` is not a support block: platforms, hosted.

**Réparer :** Write `{ "platforms": [{ "os": "macos" }], "hosted": "no" }`.

### `runtime.capabilities` {#runtime-capabilities}

A capability is missing or unknown, or its level is not native, assisted or none.

**Réparer :** List every capability of the closed list with native, assisted or none; none when the runtime cannot enforce it.

### `runtime.provides` {#runtime-provides}

A provider that is not of its kind.

**Réparer :** Name providers of the needs table under mind, channel and browser.

### `runtime.repairs` {#runtime-repairs}

A repair kind that is not in the closed list.

**Réparer :** Use the repair kinds of the chart standard.

### `runtime.tools` {#runtime-tools}

`tools.map` names a tool that is not an Alta tool or a unit that is not a word, `always` a tool that is not inner, or `mcp` lacks `{server}` or `{tool}`.

**Réparer :** Map each Alta tool to the runtime's own unit or units (`"fs.read": "read_file"`), keep `always` to memory.use, todo.use, owner.ask, skills.read, and write `mcp` like `{server}__{tool}`.

### `runtime.home` {#runtime-home}

`home` is not a folder absolute or under `~/`, or `profile` does not say how a profile's home is made (`{profile}` in `profile.home`, `profile.env` a variable name).

**Réparer :** Write `"home": "~/.<runtime>"`, and only if the runtime has named second installs, `"profile": { "home": "~/.<runtime>-{profile}", "env": "<RUNTIME>_PROFILE" }`.

### `runtime.unknown-key` {#runtime-unknown-key}

A key the manifest does not have.

**Réparer :** Remove it, or check its spelling.

### `chart.space` {#chart-space}

`space` is malformed: an unknown key or scope, `space` scope on a system, runtime, package or skill chart or on one with `services` or `hooks`, a role that is not a word (or `member`), more than 4 roles, a role naming an unknown agent, one agent with two roles, `requires` naming a role the chart holds, a `main` that is not one of its roles, `roles`, `requires`, `uses` or `main` on a chart of the machine scope, a `uses` that is not `mcp:<server>`, or a server's `share` that is not `space`.

**Réparer :** Write `"space": { "roles": { "lead": "<agent id>" } }` on an agent or team chart, or `"space": { "scope": "machine" }` without roles.

### `chart.space-cross` {#chart-space-cross}

A chart of space scope names an MCP server the machine registers for every agent (`gbrain`), or a chart of the machine scope says `share` on a server.

**Réparer :** Use the space's own knowledge tools in a chart of space scope; write `share` only in a chart of space scope.

### `chart.name-dash` {#chart-name-dash}

An agent id, an automation key, an MCP server id, a role or a flow id holds `--`.

**Réparer :** Write one dash: `--` separates a space from a name in the runtime.

### `chart.project-scope` {#chart-project-scope}

A chart of scope `project` declares `agents`, `mcp`, `flows`, `services`, `hooks`, `space.roles` or `space.uses`, or a part whose executor does not act for a project (only `project.kit` and `automation.enable` do); or one of its automations names an agent that is not `role:<role>` with the role in `space.requires`, has no part `automation.enable` that creates it, or has an `x-<runtime>` block; or a chart of space or machine scope names `project.kit`.

**Réparer :** Put the agents in a chart of space scope. For an automation, write `"agent": "role:lead"`, add `lead` to `space.requires`, and add a part `{ "do": "automation.enable", "args": { "key": "<key>" } }`.

### `chart.project-kit` {#chart-project-kit}

A part `project.kit` names a kit that is not in the engine's list, or its `minds` is not a list of 1 to 4 `need:<id>` of mind needs of the chart, each once.

**Réparer :** Name a kit of the list (`alta-architecture`); write `"minds": ["need:mind"]` with the chart's mind needs.

### `chart.project-mark` {#chart-project-mark}

`{{project_path}}` is written in a text the chart ships (an agent's file, a README): the path is given to executors only; or `{{project}}` or `{{project_title}}` in a chart that is not of scope project.

**Réparer :** Show `{{project_title}}` instead of the path; use the project marks only in a chart of scope project.

### `chart.connects` {#chart-connects}

`connects` is malformed: an unknown key, a kind that is not `channel`, `source`, `account` or `machine`, no direction for a source, a direction twice, a direction that is not `read` or `send`, any direction on another kind, `connects` on a chart that is not a module, or on a chart of scope project.

**Réparer :** Write `"connects": { "kind": "source", "directions": ["read"] }` on a module chart; a channel, an account or a part of the machine says only its kind: `{ "kind": "account" }`.

### `chart.threads` {#chart-threads}

`threads` is malformed: a peer with none or two of its forms, `agent` without `chart`, a peer naming the chart itself, an empty list or more than 8 peers, a peer twice, a limit out of range, a task name malformed or used twice in the chart, `result` not `note` or `files`, `tasks` without `answer`, `limits` without `open`, or `threads` on a chart that is not installed in a space.

**Réparer :** Write `"threads": { "answer": [{ "role": "lead" }], "tasks": [{ "name": "post.draft", "title": { "en": …, "fr": … }, "result": "files" }] }` on an agent of an agent or team chart.

### `chart.threads-tool` {#chart-threads-tool}

An agent allows `thread.open` without `threads.open`, declares `threads.open` without allowing `thread.open`, or allows `thread.read` with neither `open` nor `answer`.

**Réparer :** Allow `thread.open` and `thread.read` to the agent that declares `threads.open`, and only to it.

### `chart.threads-outward` {#chart-threads-outward}

(warning) An agent that answers threads also allows a tool of the column Net (`web.*`, `channel.send`, `media.make`, `phone.act`) or an MCP tool: another chart's words reach a tool that acts outside.

**Réparer :** Give the outward tools to an agent of the chart that answers no thread.

## L'état d'une machine {#standard-system}

Standard : [L'état d'une machine](/reference/advanced/specs/alta-system-1)

### `system.format` {#system-format}

A field of the state document has the wrong shape: `format`, a date, a list, a chart id, a version, a revision (an integer from 1; `observedRevision` left out when it equals `revision`), `pinned`, a text in English and French, a `message` (one line, 200 characters at most), `wanted` or `seen`, `lastRun`, `repairs`, `lastRepair` or an `outside` entry.

**Réparer :** Write the field as the table of the standard says: `"format": "alta.system/1"`, ISO dates, `{ "en": …, "fr": … }` for a title, `true`, `false` or one short word for `wanted` and `seen`.

### `system.key` {#system-key}

A key the document, a release, an object, a todo, an `outside` entry or a text does not have.

**Réparer :** Remove it, or check its spelling against the standard's tables.

### `system.status` {#system-status}

A value outside its closed list (a sync or health status, a reason, `repair`, `alert`, an object's `kind`, a todo's `needs`, `lastRun.ok`, `lastRepair.kind` or `result`, an `outside` kind), a `sync` on an `alive`, `ready` or `installed` proof or none on another object, or a release whose `sync` or `health` is not the worst of its objects'.

**Réparer :** Use the closed lists of the standard; give a release the roll-up of its objects (`progressing` too while `observedRevision` is lower than `revision`).

### `system.id` {#system-id}

A machine's name that is not one, an object id that is not `<target>/<space or machine>/<chart>/<kind>/<local id>`, that does not start with its release's target, space and chart, names another kind or appears twice, or one chart listed twice in one space of one machine.

**Réparer :** Build the id from the release's `target`, `space` and `chart`, the object's `kind` and its local id (a proof: `alive/<id>`, `ready/<n>`, `installed/<n>` or `part/<part id>`).

### `system.todo-step` {#system-todo-step}

A todo's `step` is not a step id of the chart's install plan, or one chart and step is listed twice.

**Réparer :** Name a generated step (`need-<id>`, `value-<id>`, `part-<id>`, `signin-<id>` or `ready-<n>`), once per chart: two objects of one part make one todo.

### `system.diff` {#system-diff}

A `synced` object whose `wanted` and `seen` differ.

**Réparer :** Make the object `out-of-sync` with the reason of the difference, or give it the same `wanted` and `seen`.

### `system.project` {#system-project}

The document's `spaces[].projects` is malformed (a project listed twice, a title, axes that are not the worst of its instances'), a release or todo names a project that is not one of its space, an object id whose `<chart>@<project>` is not its release's, or a project's path is in the document.

**Réparer :** Fix the server that wrote it: the machine's document carries a project's id and title, never its path.

### `system.space` {#system-space}

The document's `spaces` or a `space`: its shape, a space listed twice, `default` missing or not first, a release or todo of a space not listed, a role whose holder is not a release of that space, one agent holding two roles, a missing role that is held, or a space whose axes are not the worst of its releases'.

**Réparer :** Fix the server that wrote it: `checkSystem` refuses it, and the server never serves it.

### `system.connection` {#system-connection}

The document's `connections` is malformed: an id that is not `provider/…`, `chart/…` or `sites/…` or listed twice, a field that does not match its id, a provider in the wrong section, `directions` (a direction the kind does not have, `uses` outside `can`, `uses` on a connection that is not connected), `health`, `reason` or `from` on one that is not connected, `from` missing on one that is, `waits` on anything but a channel not in use yet, `usedBy` naming no release of the document, `soon` on anything but a connector chart, a `detail` that holds an address, a link or a token, `signins` on one that is not connected or malformed (a step that is not `signin-…`, a state outside the list, a date that is not ISO, a `renew` that names no release of the document); or a todo's `connection` that is not one of them.

**Réparer :** Fix the server that wrote it: `checkSystem` refuses it, and the server never serves it.

### `system.phone` {#system-phone}

The document's `phones` is malformed: not a list, an id missing or listed twice, a name or a model too long, `connected` or `accessibility` not true or false, `lastSeen` not a date.

**Réparer :** Fix the server that wrote it: `checkSystem` refuses it, and the server never serves it.

### `system.owner-voice` {#system-owner-voice}

The document's `ownerVoice` is malformed: a `state` outside absent, none, learning and ready, a count that is not a number from 0, `at` missing once something was learnt or given before.

**Réparer :** The engine writes this block from what the module `owner-voice` keeps: run `npm run guard:once` again.

### `system.setup` {#system-setup}

The document's `setup` is malformed: `done` not a boolean, `steps` or `left` not a whole number, `left` above `steps`, `at` missing on a done setup or given on one that is not.

**Réparer :** Fix the server that wrote it: `checkSystem` refuses it, and the server never serves it.

### `system.defaults` {#system-defaults}

The document's `defaults` is malformed: a kind that is not one of an account or listed twice, a provider of another kind, a tier on anything but a mind, an instance that is no release of the document or a need listed twice in a row, a need that follows the default bound to another provider, a `why` outside `pinned`, `ask`, `space`, `picked`.

**Réparer :** Fix the server that wrote it: `checkSystem` refuses it, and the server never serves it.

## Espaces {#standard-spaces}

Standard : [Espaces](/reference/advanced/specs/alta-spaces-0.1)

### `spaces.format` {#spaces-format}

The spaces file is malformed: its `format`, a title (one line, 1 to 60 characters), a date, `bindings` (a need kind and a provider of that kind), `talk` (1 to 4 channel groups), `sites`, more than 16 spaces, or `default` missing or not first.

**Réparer :** Let the server write the file: `alta space add`, `alta space rename` and `alta space remove` change it.

### `spaces.id` {#spaces-id}

A space id outside the grammar (a lower-case letter, then 1 to 31 lower-case letters, digits or dashes), ending with a dash, holding `--`, reserved (machine, all, any, spaces, charts, member), or listed twice.

**Réparer :** Choose another id, such as `atelier-nord`.

### `spaces.projects` {#spaces-projects}

A project of a space is malformed: its id (the grammar of a space id, reserved, listed twice in its space), its title (one line, 1 to 60 characters), its date, its path (not absolute, not normal, outside the home, the home itself or a hidden folder of it, a link, or the path of another project or inside or around one), its context (instructions over 8000 characters, a context file that is not a relative path of the folder or is hidden, more than 24 files, an agent not written `<chart>/<agent>`, more than 16 agents, an entry twice), or more than 32 projects in a space.

**Réparer :** Let the server write the file: `alta project add`, `alta project rename` and `alta project remove` change it, and the page of a project changes its context.

## Flows {#standard-flow}

Standard : [Flows](/reference/advanced/specs/alta-flow-0.1)

### `flow.schema` {#flow-schema}

The file is not a flow of this version, or not an object.

**Réparer :** Write `"schema": "alta.flow/0.1"` at the top of `flow.json`.

### `flow.unknown-key` {#flow-unknown-key}

A key the flow, an input, a service, a step or a verdict does not have.

**Réparer :** Remove it, or check its spelling against the tables of alta-flow-0.1.

### `flow.id` {#flow-id}

The flow's id is not a short lower-case id.

**Réparer :** Use lower-case letters, digits and dashes, 2 to 41 characters, starting with a letter.

### `flow.version` {#flow-version}

The version is not semver.

**Réparer :** Write `MAJOR.MINOR.PATCH`, such as `0.1.0`; raise it when the flow changes.

### `flow.texts` {#flow-texts}

A title, summary, label or hint is not a text with English.

**Réparer :** Write `{ "en": "…", "fr": "…" }`.

### `flow.chart` {#flow-chart}

`chart` is not a chart id, or a step has an agent and the flow names no chart.

**Réparer :** Name the chart whose agents do the agent steps: `"chart": "my-team"`.

### `flow.no-template` {#flow-no-template}

The flow holds a template mark: two opening braces, a dollar sign before a brace, or an opening angle bracket and a percent sign.

**Réparer :** A flow is data: give values through inputs and what steps write, never through templating.

### `flow.input` {#flow-input}

An input is malformed: its id, its kind, `required`.

**Réparer :** Give each input a kind (file, files, text, choice, choices) and a label.

### `flow.input-accept` {#flow-input-accept}

`accept` is not a list of file extensions, or is on an input that is not a file.

**Réparer :** Write extensions without the dot, lower case: `["mp4", "mov"]`.

### `flow.input-choices` {#flow-input-choices}

A choice input has no choices, a choice has no unique id, or a non-choice input has choices.

**Réparer :** List `choices: [{ "id": "en", "label": { "en": "English" } }]` on a choice or choices input only.

### `flow.on` {#flow-on}

`on` is malformed: an event that is not in the catalog of alta-event-0.1 and not `custom.<name>`, a `when` or a `from` that names something the event does not carry, a required input the event does not give, or a file written as a path.

**Réparer :** Write `"on": [{ "event": "audio.transcribed", "when": { "lang": "fr" }, "inputs": { "memo": { "from": "file" } } }]`, with every required input in `inputs`.

### `flow.on-schedule` {#flow-on-schedule}

A start at a time is malformed: `schedule` is not five cron fields, `tz` is not a time zone name, or it has a field of a start on an event (`when`, `batch`, `quiet`, `limit`, `key`).

**Réparer :** Write `{ "schedule": "0 8 * * 1-5", "tz": "Europe/Paris", "inputs": { … } }` with values written in the flow.

### `flow.on-pace` {#flow-on-pace}

`quiet`, `limit` or `key` of a start is malformed, or two of them cannot go together: `quiet` with `batch`, `over: "drop"` with `batch`, a `key` with nothing to pace.

**Réparer :** Write `"quiet": "30m"`, or `"limit": { "runs": 10, "per": "1h" }`, and a `key` that is a fact of the event.

### `flow.service` {#flow-service}

A service is malformed, or a step names a service the flow does not declare.

**Réparer :** Declare each online service in `services` with its id, title, hosts and data, and name it from the step.

### `flow.service-hosts` {#flow-service-hosts}

A service's hosts are not plain host names.

**Réparer :** Write host names only: `api.example.com`, no scheme, port or path.

### `flow.service-secret` {#flow-service-secret}

A service's `secret` is not the name of an environment variable.

**Réparer :** Write the NAME of the secret (`AVATAR_API_KEY`); its value stays in the owner's store, never in the flow.

### `flow.service-limit` {#flow-service-limit}

A service's `limit` is not `{ atOnce }` with a whole number from 1 to 64.

**Réparer :** Write how many steps may call the service at the same time, `"limit": { "atOnce": 2 }`, or remove `limit`.

### `flow.step` {#flow-step}

`steps` is not a list of one step or more, or holds too many.

**Réparer :** Give the flow its steps, 64 at most.

### `flow.step-id` {#flow-step-id}

A step has no id, or its id is used twice (by a step or an input).

**Réparer :** Give each step a unique lower-case id.

### `flow.step-by` {#flow-step-by}

A step's `by` is not agent, script or human, or a step has a field of another kind.

**Réparer :** Write `"by": "agent"`, `"script"` or `"human"`, with the fields of that kind only.

### `flow.agent` {#flow-agent}

An agent step names no agent, an agent its chart does not have, or a human step names one.

**Réparer :** Name an agent of the flow's chart on agent steps only.

### `flow.run` {#flow-run}

A script step does not run a file of the flow's folder ending in .mjs, .js, .py or .sh.

**Réparer :** Put the script in the flow's folder (`scripts/<name>.mjs`) and name it in `run`.

### `flow.ask` {#flow-ask}

A human step does not say what it asks (review, files, text, pick), or an agent step has `ask`.

**Réparer :** Write `"ask": "review"`, `"files"`, `"text"` or `"pick"` on a human step.

### `flow.to` {#flow-to}

`to` is on a step that is not a person's, or is not a text with English.

**Réparer :** Say who is asked on a human step only: `"to": { "en": "the client", "fr": "la cliente" }`.

### `flow.brief` {#flow-brief}

An agent step has no brief, or the brief is not a .md file of the flow's folder.

**Réparer :** Write the agent's instructions in `briefs/<step>.md` and name the file in `brief`.

### `flow.after` {#flow-after}

`after` names a step that does not exist.

**Réparer :** Name steps of this flow in `after`.

### `flow.after-cycle` {#flow-after-cycle}

The steps' `after` make a cycle.

**Réparer :** Remove one `after` of the cycle: a step that sends work back says so with `verdict.back`, not with `after`.

### `flow.each` {#flow-each}

`each` names neither a choices input nor a list written once, by an agent or a script step that comes before; or two steps read each other per different items; or a step of a list sends work back to the step that writes the list.

**Réparer :** Run a step per item of a `choices` input or of a name an earlier step writes (its folder holds `items.json`), read per item only from steps of the same `each`, and send work back only to a step of the same list.

### `flow.partial` {#flow-partial}

`partial` is not `true`, or is on a step that runs per item, or on one that comes right after no step that does.

**Réparer :** Write `"partial": true` on the step that joins the items (no `each`), with a step that has an `each` in its `after`, or remove it.

### `flow.when` {#flow-when}

`when` is malformed, or names a required input (always given).

**Réparer :** Write `{ "input": "script", "is": "absent" }` on an input with `required: false`.

### `flow.reads` {#flow-reads}

A step reads a name no input or earlier step gives.

**Réparer :** Read inputs, or what a step written before it (in its `after`, directly or not) writes.

### `flow.writes` {#flow-writes}

A name is written by two steps, is an input's name, or a person who gives files or text writes nothing.

**Réparer :** Give each output one step that writes it, under a name of its own.

### `flow.verdict` {#flow-verdict}

A verdict sends the work back to a step that does not come before it, or to a review; or a review has no verdict.

**Réparer :** Write `verdict: { "back": "<earlier step>", "max": 3 }`.

### `flow.emits` {#flow-emits}

`emits` is malformed: an event that is not a chart's (`chart.<chart id>.<name>`) and not `custom.<name>`, a fact that is not a short value, or a `from` that names no text or choice input of the flow.

**Réparer :** Write `"emits": [{ "event": "chart.studio.draft.ready", "data": { "draft": { "from": "topic" }, "kind": "course" } }]` on the step that ends the work.

### `flow.retry` {#flow-retry}

`retry` is malformed, or on a human step.

**Réparer :** Write `retry: { "times": 2, "wait": "1m" }` (0 to 5 times) on an agent or script step.

### `flow.needs` {#flow-needs}

`needs` lists something that is not a runtime capability, or is on a step that is not an agent's.

**Réparer :** Use the capabilities of alta-runtime-0.1 §2.1, on agent steps.

### `flow.tools` {#flow-tools}

`tools` lists something that is not an Alta tool.

**Réparer :** Use the Alta tools of alta-runtime-0.1 §6 (`fs.read`, `shell.run`, …).

### `flow.spends` {#flow-spends}

`spends` is not none, model or service.

**Réparer :** Write what the step may cost: `none`, `model` or `service`.

### `flow.timeout` {#flow-timeout}

A timeout is not a duration, or an agent or script step has none (a warning).

**Réparer :** Write `90s`, `30m`, `2h` or `7d`.

### `flow.outputs` {#flow-outputs}

An output is written by no step, or the flow names no output (a warning).

**Réparer :** List in `outputs` names that steps write.

### `flow.requires` {#flow-requires}

`requires` is malformed, on a step that is not an agent's, on a flow without `chart`, or names a block its chart neither declares nor reads.

**Réparer :** Write `"requires": { "blocks": { "offer": "confirmed" } }` with a block of the chart's `knowledge`.

### `flow.phone` {#flow-phone}

A step's `phone` is malformed, on a step that is not an agent's, its `covers` or `files` names what no person agreed, its `node.item` is not a key of a list's item, or its `tools` do not name `phone.see` and `phone.act` (or name them without `phone`).

**Réparer :** Write `"phone": { "node": { "from": "phone" }, "apps": ["com.example.app"], "covers": "caption", "files": "video" }` on an agent step whose `tools` hold `phone.see` and `phone.act`, `caption` written by a step a review or a pick comes after, `video` a file input; or `"node": { "item": "phone" }` on a step whose `each` names a list written by a script or agreed by a person.

### `flow.pick` {#flow-pick}

A pick is malformed: no `items`, `items` naming no name an earlier step writes, `min` above `max`, no `writes`, or `items` or `pick` on a step that does not ask pick.

**Réparer :** Write `"ask": "pick", "items": "ideas", "pick": { "max": 5 }, "writes": ["kept"]`, with the step that writes `ideas` in its `after`.

### `flow.agreeable` {#flow-agreeable}

`agreeable` is on a step that is not a human review, or on a review whose run goes on, before the next human step, into a step that spends on a paid service.

**Réparer :** Mark only a review whose next steps spend no paid service, or remove `agreeable`.

### `flow.skills` {#flow-skills}

A name of `skills` is written by no step, by a step that runs once per item, or is listed twice.

**Réparer :** List in `skills` names written by a step with no `each`: the folder holds a SKILL.md.

### `flow.approve` {#flow-approve}

The flow runs scripts and its folder changed since the owner approved it.

**Réparer :** Read the changes, then run `alta flow approve <flow>`.

## La file des décisions du propriétaire {#standard-decisions}

Standard : [La file des décisions du propriétaire](/reference/advanced/specs/alta-decisions-0.1)

### `decisions.format` {#decisions-format}

A field of the queue of decisions has the wrong shape: `format`, a date, a space or chart id, a title, a subject, a count, `needs`, `agreeable`, `reminded`, `later`, a `ref` or `notify`.

**Réparer :** The queue is built by the server only: report it, with the file.

### `decisions.key` {#decisions-key}

A key the queue, an item, a closed item, a `ref` or `notify` does not have.

**Réparer :** The queue is built by the server only: report it, with the file.

### `decisions.status` {#decisions-status}

A value outside its closed list (a kind, an ask, an outcome, a closer, `needs`), or one its kind does not allow.

**Réparer :** The queue is built by the server only: report it, with the file.

### `decisions.id` {#decisions-id}

An item's id that does not match its kind, its space or its `ref`, or an id open twice.

**Réparer :** The queue is built by the server only: report it, with the file.

## Les accords permanents {#standard-agreements}

Standard : [Les accords permanents](/reference/advanced/specs/alta-decisions-0.1)

### `agreements.schema` {#agreements-schema}

The file is not `alta.agreements/0.1`, or its `paused` or `agreements` is missing or of the wrong shape.

**Réparer :** Give agreements from the queue, never by hand: remove the file to start again.

### `agreements.agreement` {#agreements-agreement}

An agreement is malformed: its id, its space, chart, flow or step, an answer other than yes, its limits, an `until` past 90 days after `givenAt`, an unknown instance, flow or step, or a step that is not a review marked agreeable.

**Réparer :** Give agreements from the queue, never by hand; take back the one named.

### `agreements.digest` {#agreements-digest}

The flow changed since the agreement was given: its approval's digest is not the one the agreement holds, so it is void.

**Réparer :** Take back the agreement named, and give a new one from the queue once the new flow is approved.

## Apps pour Alta OS {#standard-app}

Standard : [Apps pour Alta OS](/reference/advanced/specs/alta-app-0.1)

### `app.schema` {#app-schema}

The file is not an app manifest of this version, or not an object.

**Réparer :** Write `"schema": "alta.app/0.1"` at the top of `alta-app.json`.

### `app.unknown-key` {#app-unknown-key}

A key the manifest, `requires` or a nav entry does not have.

**Réparer :** Remove it, or check its spelling against the table of alta-app-0.1.

### `app.id` {#app-id}

The app's id is not a dotted lower-case id.

**Réparer :** Use an id such as `alta.world` or `acme.notes`: lower-case words joined by dots, two to four of them.

### `app.text` {#app-text}

A `name`, `summary` or `label` is not `{ en, fr }`, is empty, or is too long (40, 200 and 32 characters).

**Réparer :** Give both languages: `{ "en": "Tasks", "fr": "Tâches" }`.

### `app.version` {#app-version}

`version` is not semver, or `requires.alta` is not a range of versions.

**Réparer :** Write `"version": "0.1.0"` and, when needed, `"requires": { "alta": ">=0.1" }`.

### `app.view` {#app-view}

`view` is not a path inside the folder to an .html file, or the file is not there.

**Réparer :** Build the app's page into its folder and name its entry: `"view": "view/index.html"`.

### `app.icon` {#app-icon}

`icon` is not a path inside the folder to an .svg file, the file is not there, or it is over 16 KB.

**Réparer :** Put a small SVG in the folder and name it: `"icon": "icon.svg"`, or remove `icon` (the app's first letter is shown).

### `app.nav` {#app-nav}

`nav` does not list 1 to 8 entries, an entry's id is malformed or listed twice, or its `path` is not a hash.

**Réparer :** Give each entry a short id, a label and a hash: `{ "id": "tasks", "label": { … }, "path": "#tasks" }`.

### `app.register` {#app-register}

`register` is not impersonal or familiar.

**Réparer :** Leave it out (impersonal: the words address nobody), or write `"familiar"` for an app whose own page speaks familiarly (French "tu").

### `app.docs` {#app-docs}

`docs` is not an https address.

**Réparer :** Write the https address of the app's space of the docs, or remove `docs`.

### `app.duplicate` {#app-duplicate}

Two apps of one build or one server have the same id.

**Réparer :** Give each app its own id.

## Les onglets de la page d'une instance {#standard-os}

Standard : [Les onglets de la page d'une instance](/reference/advanced/specs/alta-os-extension-0.1)

### `os.extension` {#os-extension}

`extensions["alta.os"]` has a key other than `views` and `memory`, has neither, or `views` is not a list of 1 to 6 views.

**Réparer :** Write `"alta.os": { "views": [{ "id": "content", "title": { … }, "sections": [ … ] }] }`.

### `os.view` {#os-view}

A view is not `{ id, title, lead?, sections }`, its id is malformed or used twice, or it has not 1 to 6 sections.

**Réparer :** Give each view its own lower-case id, a title and 1 to 6 sections.

### `os.text` {#os-text}

A title or a lead is not `{ en, fr }`, a language is empty, or it is too long (32 characters for a view's title, 60 for a section's, 240 for a lead).

**Réparer :** Give both languages: `{ "en": "Content", "fr": "Contenus" }`.

### `os.section` {#os-section}

A section's `kind` is not documents, flows, decisions or values, it has a key its kind does not take, or its list is empty, too long (12), or names an id twice.

**Réparer :** Write `{ "kind": "flows", "title": { … }, "flows": ["<flow id>"] }`: `kinds` for documents, `flows` for flows and decisions, `values` for values.

### `os.kind` {#os-kind}

A section of documents names a kind the chart does not write.

**Réparer :** Name a kind of `knowledge.writes`, or declare it there first.

### `os.memory` {#os-memory}

`memory` is not `{ import, follow?, ask? }`, `import` is missing, or `ask` is not a list of 1 to 12 flows, each once.

**Réparer :** Name the flows of the memory: `"memory": { "import": "<flow id>", "follow": "<flow id>", "ask": ["<flow id>"] }`.

### `os.flow` {#os-flow}

A section of flows or decisions, or `memory`, names a flow the chart does not ship.

**Réparer :** Name a flow of `flows` (the id of `flows/<id>`).

### `os.value` {#os-value}

A section of values names a value the chart does not declare.

**Réparer :** Name a key of `values`.

## Ce que sait un espace {#standard-knowledge}

Standard : [Ce que sait un espace](/reference/advanced/specs/alta-knowledge-0.1)

### `document.header` {#document-header}

`alta lint` on a document: the header's shape, a key it does not have, `confirmed: true` without a seal, an engine kind with `source: "agent"`, a text too large or one that looks like a secret.

**Réparer :** Let the server write the header; a document written by hand is an `owner.note` added through the page.

### `profile.format` {#profile-format}

`alta lint` on `profile.json`: its shape, a text over its block's `max`, a `confirmed` without a seal.

**Réparer :** Change blocks through the page or `alta knowledge`, never by hand.

## Tableaux de bord faits par les agents {#standard-dashboard}

Standard : [Tableaux de bord faits par les agents](/reference/advanced/specs/alta-dashboard-0.1)

### `dashboard.schema` {#dashboard-schema}

The file is not the manifest of a dashboard of this version, or not an object.

**Réparer :** Write `"schema": "alta.dashboard/0.1"` in the manifest, the file `<name>.json` beside the page `<name>.html`.

### `dashboard.field` {#dashboard-field}

A field of the manifest is malformed: a key it does not have, a `title` that is not one line of 1 to 80 characters (or `{ en, fr }`), an `agent` not written `<chart>/<agent>`, an `updatedAt` that is not an ISO date.

**Réparer :** Keep `schema`, `title`, and when they apply `agent` and `updatedAt`; write the date as `2026-12-21T08:00:00Z`.

## La mémoire tenue par un chart {#standard-memory}

Standard : [La mémoire tenue par un chart](/reference/advanced/specs/alta-memory-0.1)

### `memory.schema` {#memory-schema}

The file is not a memory of this version, or not an object.

**Réparer :** Write `"schema": "alta.memory/0.1"` in `memory/memory.json`, in the folder of the chart's instance.

### `memory.field` {#memory-field}

A field of the memory is missing, malformed, too long or unknown, or a path is not sorted by date.

**Réparer :** Follow the fields of the standard: days as `2026-12-21`, dates as `2026-12-21T08:00:00Z`, each path from its oldest moment to its newest.

### `memory.ref` {#memory-ref}

A moment names a source that is not in `sources`, a link names a page that is not in `pages`, or an id is used twice.

**Réparer :** List every source a path names in `sources`, and link only pages the document holds.

## Échanges entre agents {#standard-thread}

Standard : [Échanges entre agents](/reference/advanced/specs/alta-thread-0.1)

### `thread.schema` {#thread-schema}

The file is not a thread of this version, or not an object.

**Réparer :** Thread files are written by the engine: report the file as a bug of the engine, with its `schema`.

### `thread.key` {#thread-key}

A key the thread, a side, its limits, a turn or its result does not have.

**Réparer :** Thread files are written by the engine: report the file as a bug of the engine.

### `thread.field` {#thread-field}

A field of the thread is malformed: its id, space, kind and task, subject, a side (`from`, `to`, two charts), depth and parent, limits, a date, a turn's size or files, its result's state, note or files.

**Réparer :** Thread files are written by the engine: report the file as a bug of the engine.

### `thread.state` {#thread-state}

The state does not fit the fields: a result or a closing date on a waiting thread, `waiting` on a closed one or for the side that just wrote, a closed thread without its result, files on a result that is not `done`.

**Réparer :** Thread files are written by the engine: report the file as a bug of the engine.

### `thread.turns` {#thread-turns}

The turns are not numbered from 1 in order, the opener does not write the first and the sides do not take turns, or there are more than `limits.turns`.

**Réparer :** Thread files are written by the engine: report the file as a bug of the engine.
