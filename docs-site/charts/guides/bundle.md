---
title: Bundle a whole service
type: guide
description: "Write a bundle chart: one install that brings several published charts into a space after one consent, each as its own instance."
---

# Bundle a whole service

By the end of this page, a bundle chart lists three published charts, one of them optional, passes `alta lint` alone and with its members, and shows its plan with `alta template`.

A bundle (`"kind": "bundle"`) installs a whole service in one go: the lead of a space and the agents that work with it, the agents of a shop, a sales team. Its only content is the list of its **members**, `requires.charts`. It copies nothing. Each member is installed as its own instance of the space, with its own release, role, values, needs and updates, exactly as if it were installed alone. A member made to be installed once per machine is installed for the machine, not in the space: here `morning-brief`, which uses the machine's memory.

A store shows a bundle as a pack ("Pack · 3 charts in one install"), and its preview lists the members, the optional ones marked.

<Prereqs time="10 minutes">

- The [Quickstart](/start/quickstart): `alta lint` and `alta template`.
- [Install an agent in a space](/charts/guides/spaces): the members of a bundle are installed in one space, and a member may give or require a role there.
- `git`, to copy the example folders.
- Nothing else: every command of this page reads folders and installs nothing.

</Prereqs>

<Steps>

<Step title="Get the bundle and its members" id="get">

`alta chart new` has no skeleton for a bundle: a bundle is one short `chart.json`. The finished one is in the repository's examples, next to the three charts it lists. Copy the four folders:

```sh [Terminal]
git clone https://github.com/altasystem-ai/alta.git
cp -r alta/examples/chart-bundle/space-starter alta/examples/chart-agent/space-lead alta/examples/chart-agent/social-posts alta/examples/chart-agent/morning-brief .
```

`space-starter/chart.json` is the whole bundle:

<!-- example: examples/chart-bundle/space-starter/chart.json -->
```json [space-starter/chart.json]
(drawn from the example)
```

Besides what every chart says (its id, version, texts, author, licence, price, origin, `source` and `support`), a bundle has three things:

| Field | What a bundle writes |
|---|---|
| `kind` | `"bundle"` |
| `requires.charts` | its members: 2 to 12 published charts, in the order they are installed |
| `parts`, `capabilities` | `[]` and `[]`: a bundle does nothing itself |

It has no agent, value, need, sign-in, flow or proof of its own, and says no `locality`, `external` or `privacy`: what a bundle asks for is what its members ask for.

</Step>

<Step title="List the members" id="members">

<!-- example: examples/chart-bundle/space-starter/chart.json#/requires -->
```json [space-starter/chart.json: requires]
(drawn from the example)
```

Each member is a published chart, named by its `id` with the range of versions the bundle accepts.

- **A kind a bundle can hold.** A member is an `agent`, a `team`, a `module`, a `skill` or a `content` chart. Never a `system`, a `runtime`, a `package` or another bundle.
- **The order is the install order.** `space-lead` gives the role `lead` and `social-posts` requires it, so the lead is listed first.
- **One member per role.** Two members that give the same role of the space cannot both be installed.
- **`"optional": true`** marks a member the owner may leave out at the consent. Without that choice, it is installed. At least one member is not optional.
- **Listed once.** A chart is a member only once.

</Step>

<Step title="Check it" id="check">

```sh [Terminal]
alta lint space-starter
```

<!-- example: docs-site/.generated/bundle/lint.txt -->
```text [Output]
(drawn from the CLI)
```

`0 errors` is the line to look for. To see a refusal, remove the last two members from `requires.charts`, so that one is left, and run the command again:

```sh [Terminal]
alta lint space-starter
```

<!-- example: docs-site/.generated/bundle/lint-one-member.txt -->
```text [Output]
(drawn from the CLI)
```

The `detail:` line says what this file got wrong, and `fix:` what to write. Put the two members back. Every case of the rule: <ErrorRef id="chart.bundle" />.

</Step>

<Step title="Check it with its members" id="check-members">

Read alone, a bundle only knows the ids of its members. Give `alta lint` their folders too, and it also checks what only they say: that each one is of a kind a bundle holds, and that their roles fit together.

```sh [Terminal]
alta lint space-starter space-lead social-posts morning-brief
```

<!-- example: docs-site/.generated/bundle/lint-members.txt -->
```text [Output]
(drawn from the CLI)
```

Now list `social-posts` before `space-lead` in `requires.charts`, and run it again:

```sh [Terminal]
alta lint space-starter space-lead social-posts morning-brief
```

<!-- example: docs-site/.generated/bundle/lint-order.txt -->
```text [Output]
(drawn from the CLI)
```

A warning, not an error: the install would stop at `social-posts`, which asks for a lead that is not there yet. Put `space-lead` first again. Two members that give the same role are an error of the same rule: <ErrorRef id="chart.bundle-roles" />.

</Step>

<Step title="Read the plan" id="plan">

```sh [Terminal]
alta template space-starter
```

<!-- example: docs-site/.generated/bundle/template.txt -->
```text [Output]
(drawn from the CLI)
```

Nothing is installed. The plan of a bundle has no part. Its proofs are generated: one `chart` check per member that is not optional, so `morning-brief` has none. A bundle never declares proofs of its own.

The risk and the network lines are those of the folder alone, which asks for nothing. What the owner agrees to is computed on the machine, where the members are known: one consent that adds up what each member to install asks for, with the highest risk, each need, what leaves the machine and what repairs itself. The next step shows it.

</Step>

<Step title="Install it in a space" id="install">

A bundle is installed like any chart, in the space it serves, and the install goes through the server of Alta OS ([Install a chart on a Mac](/start/first-install)): `alta install <bundle> --space <space>` prints the plan and installs nothing, and `--yes` runs it. The members are looked up among the charts the machine already has: those pulled from a charts repository (`alta pull <id>`, in [Find and install a chart](/marketplace/find-and-install)) and the chart folders copied to it.

Here is the plan of `alta install space-starter --space acme`, as a test server prints it for a Mac that has the three members, in a new space `acme`:

<!-- example: docs-site/.generated/bundle/install.txt -->
```text [Output]
(drawn from the CLI)
```

After the risk, the network line and the proofs of the folder, `members:` says what the install does with each member:

| In the plan | What it means |
|---|---|
| `installed by this bundle` | the member is installed as its own instance of the space, with its own plan; what needs an answer waits for the owner on that member's page |
| `already here (<version>)` | a version in the bundle's range is installed in the space: nothing is asked again |
| `blocked (<reason>)` | the machine or the space refuses the member, and the bundle with it |

`consent:` is the one consent the owner gives: what each member brings, each need, the highest risk with every reason, the online services, and what is always asked.

With `--yes`, the bundle's release is recorded, then each member has its line: `recorded, its install goes on`, or `already here`. `alta install` installs the optional members too: it has no option to leave one out.

A blocked member greys the bundle: it is not installable, and the first line of the plan names each blocked member with its reason. Here on a machine that has none of the three:

<!-- example: docs-site/.generated/bundle/install-greyed.txt -->
```text [Output]
(drawn from the CLI)
```

Nothing is recorded, with or without `--yes`, and the command fails.

| The first line says | What it means |
|---|---|
| `<id> <range> is not in the catalog here` | the machine has no version of the member in the bundle's range: pull the member first |
| `<id> cannot be installed here (<reason>)` | the member is refused as it would be alone, for a [reason](/charts/concepts/conditions) such as `RoleTaken`: another agent of the space already has the role it gives |

A member that cannot be recorded once the consent is given is said `not recorded (<reason>)`: the others go on, the bundle is not ready, and the command fails.

<Callout type="note">

The three members of this page are examples: the online services they name do not exist. Stop at the plan with them, and install a bundle whose members are published.

</Callout>

</Step>

</Steps>

## After the install

- **Each member follows its own versions.** The bundle only fixes ranges. A new version of the bundle that adds a member or widens a range asks the owner again.
- **Removing the bundle removes its release only.** The members stay, and each one is removed on its own.
- **Removing one member is allowed.** The bundle's proof of that member then fails: the bundle is no longer ready.

## Pitfalls

| Do | Avoid |
|---|---|
| The member that gives a role listed before those that require it | A member whose lead comes later in the list: its install stops |
| Ranges that follow the members (`^0.1.0`, `>=0.4.0 <1.0.0`) | One exact version: the bundle is out of date at each release of a member |
| `optional` on what a service can do without | Every member optional: the bundle is refused |
| The members on the machine before the bundle (`alta pull <id>`) | The bundle first: it is greyed as long as a member it installs is missing |
| A value, a need or a sign-in in the member that uses it | A section of its own in the bundle: it is refused |

The bundle and its members are in the repository, at `examples/chart-bundle/space-starter` and `examples/chart-agent/`: the blocks of this page are drawn from them.

<NextSteps :items="[
  { title: 'Install an agent in a space', text: 'A chart per space, its roles and what the space shares.', link: '/charts/guides/spaces', kind: 'guide' },
  { title: 'Dependencies', text: 'What a chart requires, and how ranges are read.', link: '/charts/concepts/dependencies', kind: 'concept' },
  { title: 'Publish a chart', text: 'List the bundle and its members on the store.', link: '/marketplace/publish', kind: 'guide' },
  { title: 'Chart reference', text: 'Every field of a chart.', link: '/charts/reference', kind: 'reference' },
]" />
