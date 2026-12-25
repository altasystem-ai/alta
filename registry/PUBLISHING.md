# Publishing a chart

You wrote a chart and want other people to find it with `alta search`. This page says how to list it here, what the
checks look for, and how to update it. The rules behind it are in [MODERATION.md](MODERATION.md).

## Before you start

1. Your chart passes `alta lint --strict` on your machine, with no warning.
2. It never says who reviewed it nor where it comes from: this repository does, in its index.
3. Unless it holds only data, it says `"privacy": "shareable"` in `extensions["ai.altasystem.store"]`. That turns on the privacy rules:
   no secret, token, e-mail address, home path or word of your private keyword list in any file.
4. It says every online service it talks to, in `external.services` of `extensions["ai.altasystem.engine"]` (name,
   hosts, when, what data leaves the machine). How local it is (`local`, `local-first`, `cloud`) is worked out from
   that and from what the chart names. Say the truth here: a chart whose text
   sends people or the agent to hosts it did not declare is flagged by the audit and shown to the owner.
5. Its files are text (`.md`, `.txt`, `.json`, `LICENSE`, `NOTICE`) and images (`.png`, `.webp`, `.jpg`). No script,
   no executable bit, no archive, no symbolic link, no hidden file. A chart is data; Alta runs only its own code.
6. It has a licence you may use (`"license"`: an SPDX identifier such as `MIT` or `Apache-2.0`).
7. It is free. Paid charts are not open in this repository.

## Your publisher file

The first time, your pull request also adds `publishers/<your id>.json`:

```json
{
  "id": "your-id",
  "name": "Your name or your group's",
  "url": "https://your-site.example.org",
  "tier": "community",
  "github": "your-github-login"
}
```

- `id` is the file name: lower case letters, digits and dashes. It is the name of your charts' `author`, in that form: `Quiet Lab`
  gives `quiet-lab`.
- `github` is the login that opens your pull requests. The checks refuse a chart whose publisher file names another
  login than the author of the pull request.
- `tier` is `community`. A moderator sets `verified` after checking who you are (MODERATION.md, "Verified
  publishers"); you never set it yourself.
- `keys` (optional): your Ed25519 public keys, `[{ "id": "…", "alg": "ed25519", "public": "<base64>" }]`, for the
  signed publish attestations a later version of `alta` checks.
- No e-mail address: the index is public.

## Two ways to list a chart

**A pointer** (most charts): the chart stays in your repository; you add `sources/<id>.json`:

```json
{
  "git": "https://github.com/you/evening-walk",
  "commit": "<the full 40-character commit>",
  "path": "chart",
  "sha256": "<the tree digest that alta package prints>"
}
```

`commit` is a full commit, never a branch or a tag: what was checked is what people get. `path` is the folder of the
chart in your repository (leave it out when `chart.json` is at the root). `sha256` is the tree digest:

```sh
git checkout <commit>
alta package chart        # prints the tree digest (and the archive, which you do not need to send)
```

**Kept here**: small charts may live in this repository, in `charts/<id>/`. The index records this repository's
commit as their source.

Either way, the folder name or the file name is the chart's `id`.

## The pull request

Open it from a fork. The template asks for the output of `alta lint --strict` and `alta package`. Then the checks
run, with no secret and a read-only token; the tools come from this repository's main branch, so a pull request
never changes the rules it is checked against:

| Check | Refuses when |
|---|---|
| What may change | the pull request touches another publisher's chart, another publisher's file, `index.json`, its signature, the archives, or the repository's own files; a chart is deleted; a published version changes without a new version number; a new id is reserved or was used before |
| Lint | `alta lint --strict` finds an error or a warning: schema, floors, privacy rules, locality floor |
| Digest | the content of your repository at `commit` does not have the tree digest of the pointer |
| File types | a file is not text or an allowed image, is executable, a link, an archive, hidden, or not UTF-8 |
| Text audit | (does not refuse; gives a status, see below) |

Reserved ids: anything starting with `alta-`, `core-`, `openclaw-`, `claude-` or `official-`, and a few names
(`alta`, `openclaw`, `anthropic`, `claude`, `official`, `tests`, `docs`, `index`). An id stays reserved after a
withdrawal.

The **text audit** reads every text file and gives one status, written in the job summary:

| Status | When | What happens |
|---|---|---|
| `pass` | nothing found | listed as Community once merged |
| `warn` | an address whose host is not in `external.services`, or a long encoded run (base64, hex) | listed; the status is shown next to the version |
| `review` | hidden or bidirectional Unicode, zero-width characters, a download piped into a shell, an instruction to ignore rules or to send secrets away, a mention of a credential store (SSH keys, keychains) | a moderator reads the files before merging; once merged it stays `pending` (not installable) until a moderator records a decision |
| `error` | a file type the gate refuses | the check fails: fix the files |

A finding names the file, the line and the rule. It never quotes the text, so the report can be read in public.
Most `review` findings are fixed by rewording ("the agent never reads `~/.ssh`" still mentions it: say "the agent
reads only its own notes" instead), or by removing an invisible character your editor left.

A moderator merges. After the first merge of a chart, a moderator adds its line to `CODEOWNERS`: from then on, you
are asked to review any change someone else proposes to it, and the checks know it is yours.

## Updating

Change the pointer (`commit`, `sha256`) or the folder, and raise `version` in `chart.json`. A version that was
published never changes. Fill `changes` in the chart: the people who update read it before they say yes. A change that
widens what the chart asks (a new service, a new host, a new kind of data, a new capability) makes every owner say
yes again on their machine.

## Deprecating, renaming, withdrawing your chart

Open an issue or a pull request that says so; a moderator writes it in `moderation.json`
(`deprecated`, `replacedBy`, `aliases`, or `withdrawn` with a reason). Nothing is deleted from the index, so that
machines that installed it learn about it.

## What happens after the merge

On the main branch, CI fetches every pointer at its commit, audits every version no moderator has decided yet,
builds `index.json` with `alta repo index`, writes the archives, signs the index and serves it. Your version is
installable when its status is `pass`, `warn` or `review`, at the next `alta repo update` of each machine.
