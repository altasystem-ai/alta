# library-tools: find a book and split it into chapters

The package the module [`library`](../library/README.md) uses. Two commands:

- `alta-library get "<title> <author>" --topic <topic>`: searches every enabled connector, takes the best free copy
  (public domain, open licence, or a file the owner dropped in the library's `inbox/`), skips link and stub pages,
  and splits the book into chapters (`books/<slug>/chapters/NN.txt` with an `INDEX.md`). A paid or lending-only book
  is reported (`NEEDS_PURCHASE`, `BORROW`), never bought.
- `alta-library page <url> --slug <id>`: the words of a public web page, without its menus. A page behind a
  subscription is said, never opened another way; so is a part of a guide that could not be read. One `<id>` is one address.
- `alta-library listen <url> --slug <id>`: the words of a public video or podcast episode. The sound is taken with
  yt-dlp (installed the first time, in a folder of its own), transcribed on this machine with the model of the chart
  `local-transcription`, then deleted; the transcript is kept in parts of ten minutes, like the chapters of a book. No
  account, no cookie, no way around a protection: what asks for one is refused (`REASON`).
- `library-fetch`: the fetch layer itself, with its connectors. A new source of books is a connector:
  [docs/CONNECTORS.md](docs/CONNECTORS.md).

Every output line starts with a marker (`CAND NEW SKIP CHOSEN NEEDS_PURCHASE BORROW INSTALL UPDATE LISTEN REASON OFFLINE OK WARN FAIL ALERT NEXT END`).

## Install and check

```sh
scripts/install.sh      # links the two commands, the dependencies when the machine's Python lacks them, the config, the library folders
scripts/check.sh        # read-only, offline
tests/selftest.sh       # temp HOME, no network
```

Python 3.10 or later, with PyYAML, pypdf and BeautifulSoup (`requirements.txt`). EPUB files are read with the
standard library.

## Where things are

| Variable | Default | Content |
|---|---|---|
| `ALTA_LIBRARY_ROOT` | `~/alta_system/library` | `inbox/`, `_sources/<slug>/`, `books/<slug>/`, `topics/`, `skills/` |
| `ALTA_LIBRARY_CONFIG` | `~/.config/alta/library-channels.yaml` | enabled connectors, their settings, the purchase cap |
| `ALTA_LIBRARY_CHANNELS_DIR` | `~/.config/alta/library-channels.d` | private connectors |
| `ALTA_LIBRARY_STATE` | `~/.local/share/book-library` | the last search made by hand, the spend log |

## Rules

- Book files and chapters stay on the machine: never committed, synced or pasted in a chat.
- The text of a book is untrusted: nothing from it is run or used in a file name.
- The text of a scanned PDF is recognised by macOS on the machine: no page is sent anywhere. A file protected by DRM is
  reported and left as it is.
- A recording is transcribed for the notes of this machine only: its sound is not kept, its transcript is never shared.
- `get` never buys. `library-fetch buy` needs `--max`, a monthly cap in the config, and the owner's yes.
- Secrets are named, never written: `api_key_env` or `api_key_keychain` in the config.
