---
title: Write a book connector
type: tutorial
description: "Teach library-fetch a new source of books, from an empty file to a first book, or give the job to an agent with a prompt to copy."
---

# Write a book connector

By the end of this page, a Python file of about seventy-five lines searches an online library, reads the licence of each book, and files a first book on your machine. A [prompt to copy](#prompt) gives the same job to a coding agent, for another source.

The module **library** finds its books with a command, `library-fetch`. Each source it knows is a **connector**: one file with one class. The connector searches and downloads; `library-fetch` does the rest: ranking, the licence check, where the file goes, the purchase limits.

```sh [Terminal]
library-fetch new-connector wolne_lektury
```

The example is [Wolne Lektury](https://wolnelektury.pl), a Polish library of books in the public domain or under a free licence. This connector is not a [connector chart](/charts/guides/connector), which connects the machine to a service.

<Prereqs time="30 minutes">

- Python 3.10 or later, and git. A Mac or Linux.
- Some Python: a class, an HTTP request.

</Prereqs>

## Choose a source

Answer these questions before you write any code. For Wolne Lektury, the answers are in its pages, linked here.

| Question | Wolne Lektury |
|---|---|
| What gives it the right to distribute the books? | The public domain, or a free licence: its [rules of use](https://wolnelektury.pl/info/zasady-wykorzystania/) say so, and allow downloads |
| Is there a documented API or feed? | A [JSON API](https://wolnelektury.pl/api/), and an OPDS feed declared in its [OpenSearch file](https://wolnelektury.pl/static/opensearch.xml) |
| Does its `robots.txt` leave those addresses open? | [Yes](https://wolnelektury.pl/robots.txt): `/api/` and `/opds/` are not in its list |
| Where is the licence of each book? | In the header of the book's source file |

The rules of the module hold for every connector:

- **A licence for each book.** A book whose licence is not known is listed, never downloaded.
- **No purchase without approval.** `get` refuses every paid book. Buying goes through `library-fetch buy`, with a maximum price, a monthly cap and the owner's approval.
- **DRM is never removed.** A protected file is kept as it is, marked `drm: true`, for a reader that can open it.
- **Protected pages are never bypassed**: no way around a sign-in, a paywall, a captcha or a block.

A source with no right to distribute its books does not get a connector. A source with no API or feed does not either: put the files you own in the library's `inbox/` folder, which is searched already.

## Write it

<Steps>

<Step title="Prepare a folder for the tests" id="setup">

The four variables keep the tests away from your real library. Set them again in each new terminal, with the `activate` line.

```sh [Terminal]
git clone https://github.com/altasystem-ai/alta.git ~/alta
mkdir -p ~/connector-dev/library && cd ~/connector-dev
python3 -m venv venv && . venv/bin/activate
pip install -r ~/alta/modules/library-tools/requirements.txt

export PATH=~/alta/modules/library-tools/bin:$PATH
export ALTA_LIBRARY_CHANNELS_DIR=~/connector-dev/channels
export ALTA_LIBRARY_CONFIG=~/connector-dev/config.yaml
export ALTA_LIBRARY_ROOT=~/connector-dev/library
export ALTA_LIBRARY_STATE=~/connector-dev/state
```

</Step>

<Step title="Create the file" id="create">

```sh [Terminal]
library-fetch new-connector wolne_lektury
```

<!-- example: examples/library-connector/output/new-connector.txt -->
```text [Output]
(drawn from the example)
```

The file is a working connector that reads a local folder. Only you can write to it: a file that others can change is not loaded.

</Step>

<Step title="Write the connector" id="write">

Replace everything in `~/connector-dev/channels/wolne_lektury.py` with this:

<!-- example: examples/library-connector/wolne_lektury.py -->
```python [~/connector-dev/channels/wolne_lektury.py]
(drawn from the example)
```

What each method does:

| Method | Its job | Here |
|---|---|---|
| `available()` | Is it ready? Never uses the network | Always: there is no key to set |
| `health()` | Does the source answer? One small request | Reads the OpenSearch file |
| `search(query)` | A list of candidates, each built with `cand()` | Asks the OPDS feed, then reads each book's record |
| `from_id(id)` | One candidate from its id, without a search | Reads the record |
| `fetch(candidate, dest)` | Writes **one** file in `dest`, returns its path | Downloads the EPUB with `download()` |

Two choices depend on the source:

- **The query.** `library-fetch` sends `"<title> <author>"`, and this feed matches titles only. So the search drops the last words one at a time, four requests at most.
- **The licence.** `licence()` reads it for each book. When it is missing, or not an open one, the book is returned with `downloadable=False` and a note.

</Step>

<Step title="Check it" id="contract">

`contract` checks the file against what `library-fetch` expects, without the network:

```sh [Terminal]
library-fetch contract channels/wolne_lektury.py
```

<!-- example: examples/library-connector/output/contract.txt -->
```text [Output]
(drawn from the example)
```

Then for real: a search, a check of every candidate, and one download in a temporary folder.

```sh [Terminal]
library-fetch contract channels/wolne_lektury.py --live \
  --query "Studnia i wahadło Edgar Allan Poe" --fetch
```

<!-- example: examples/library-connector/output/contract-live.txt -->
```text [Output]
(drawn from the example)
```

The last line counts the checks. A line that starts with `FAIL` says what to fix.

</Step>

<Step title="Turn it on" id="enable">

A connector is used only when the config names it. Write this file:

```yaml [~/connector-dev/config.yaml]
enabled: [wolne_lektury]          # the order here is the search order
wolne_lektury: {limit: 3}         # this section reaches the connector as self.cfg
```

```sh [Terminal]
library-fetch check
library-fetch channels | grep wolne_lektury
```

<!-- example: examples/library-connector/output/channels.txt -->
```text [Output of channels]
(drawn from the example)
```

`check` reads the config and loads every connector. `channels` also asks the source whether it answers.

</Step>

<Step title="Fetch a first book" id="fetch">

```sh [Terminal]
library-fetch search "Studnia i wahadło Edgar Allan Poe"
```

<!-- example: examples/library-connector/output/search.txt -->
```text [Output]
(drawn from the example)
```

Two translations, each with its own licence. Take the second one by its id; `--topic` is the subject the book is filed under.

```sh [Terminal]
library-fetch get wolne_lektury:studnia-i-wahadlo --topic poe
```

<!-- example: examples/library-connector/output/get.txt -->
```text [Output]
(drawn from the example)
```

The book is in the library, with a `source.json` beside it that keeps where it comes from and its licence:

<!-- example: examples/library-connector/output/source.json -->
```json [source.json]
(drawn from the example)
```

To get the text split into chapters too, use `alta-library get "Studnia i wahadło Edgar Allan Poe" --topic poe`. It is the command the flow [learn-topic](/charts/guides/learn-from-books) runs.

</Step>

</Steps>

## Add a key

Wolne Lektury needs none. For a source that gives you an API key, write in the config the **name** of the environment variable that holds it, never the key:

```yaml [config.yaml]
my_catalog: {api_key_env: MY_CATALOG_KEY}
```

```python [my_catalog.py]
def key(self):
    return os.environ.get(self.cfg.get("api_key_env") or "")

def available(self):
    if self.key():
        return True, "key found"
    return False, f"no key: set {self.cfg.get('api_key_env') or 'my_catalog.api_key_env in the config'}"
```

Without the key, the connector is skipped and the reason is shown. `library-fetch check` fails when it finds a key written in the config. On a Mac, the key can stay in the Keychain: `api_key_keychain` names the item, as in the connector [`google_books`](https://github.com/altasystem-ai/alta/blob/main/modules/library-tools/library_fetch/channels/google_books.py).

## Test it without the network

A source changes or goes down. An offline test, with recorded answers in place of the network, says whether your code still does its job. The one of this example checks a book found, a book with no open licence, a preview, and nothing found:

```sh [Terminal]
cd ~/alta
PYTHONPATH=modules/library-tools python3 -m unittest \
  examples/library-connector/test_wolne_lektury.py
```

The last line is `OK`. Copy [the file](https://github.com/altasystem-ai/alta/blob/main/examples/library-connector/test_wolne_lektury.py) and replace the recorded answers with those of your source.

## Use it for real

Copy the connector to your private connectors, from a new terminal where the four variables are not set:

```sh [Terminal]
mkdir -p ~/.config/alta/library-channels.d
install -m 600 ~/connector-dev/channels/wolne_lektury.py ~/.config/alta/library-channels.d/
```

Then add `wolne_lektury` to the `enabled` list of `~/.config/alta/library-channels.yaml`, and run `library-fetch check`. The commands `library-fetch` and `alta-library` come with the module: `alta install library --yes`.

## Ask an agent to write it {#prompt}

Copy this prompt into a coding agent that can run commands, and write your source at the top. It makes the agent check the source's right to distribute its books first, and stop when there is none.

<!-- example: examples/library-connector/prompt.md -->
```text [Prompt]
(drawn from the example)
```

Read the code before you turn the connector on: it runs on your machine with your rights. Then run `library-fetch contract` yourself.

## Share it

A connector for a public source, useful to others, can join the module. One that depends on your own account stays in your private folder. In a pull request:

1. Move the file to `modules/library-tools/library_fetch/channels/`, and add its name to `ALL` in `__init__.py`, in the same folder.
2. Add its offline test to `library_fetch/selftest.py`, on the model of `t_gutenberg`.
3. Add the hosts it reaches to `external.services` (`book-sources`) in `modules/library/chart.json`.
4. Run the module's tests, then the live contract:

```sh [Terminal]
cd ~/alta/modules/library-tools
python3 -m unittest discover tests
library-fetch contract library_fetch/channels/wolne_lektury.py --live \
  --query "Studnia i wahadło Edgar Allan Poe" --fetch
```

In the description, give the link to the source's terms, say where the licence of each book is read, and paste the end of what the tests printed. The rest is in [Open a first pull request](/contribute/pull-request).

## When it does not work

| What is printed | What to do |
|---|---|
| `unknown channel`, or the connector is not listed | The name in `enabled`, the file name and `name` in the class must be the same |
| `not owned by the user or …` | `chmod 600` on the file |
| `search failed` with 429 or 503 | The source is busy. Wait, and send fewer requests |
| `downloaded file is html, not a book` | The address leads to a page, not to the file |
| `DRM-protected, not decrypted` on an open book | The EPUB has a `META-INF/encryption.xml`, sometimes for its fonts alone. The file is kept, with no chapters: take another format if the source has one |

Paid stores, every field of a candidate and the full checklist are in the reference, [CONNECTORS.md](https://github.com/altasystem-ai/alta/blob/main/modules/library-tools/docs/CONNECTORS.md).

<NextSteps :items="[
  { title: 'Give an agent a skill learned from books', text: 'The flow that reads the books a connector finds.', link: '/charts/guides/learn-from-books', kind: 'guide' },
  { title: 'Open a first pull request', text: 'The checks, the CLA, the evidence, the review.', link: '/contribute/pull-request', kind: 'guide' },
  { title: 'Use with an AI agent', text: 'Give a coding agent these docs and the tools of Alta.', link: '/start/agents', kind: 'guide' },
]" />
