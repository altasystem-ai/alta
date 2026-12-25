# Writing a library-fetch connector

A **connector** (called a *channel* in the code) is one Python file that teaches `library-fetch` how to find books in one source and fetch one file from it. The core takes care of the rest: config, ranking, caching search results, the licence gate, DRM detection, where files land, `source.json`, the purchase limits and the spend log.

New to this? The tutorial [Write a book connector](https://docs.altasystem.ai/charts/guides/library-connector) goes from an empty file to a first book, and holds a prompt that asks an agent to do it. This page is the reference.

This guide is written for humans and for agents. An agent that follows it end to end should produce a connector that passes `library-fetch contract`.

## 1. Where connectors live

| Kind | Location | Who |
|---|---|---|
| Core | `library_fetch/channels/<name>.py` + listed in `library_fetch/channels/__init__.py:ALL` | Shared, public sources. Added by PR to this repo. |
| Private | `$ALTA_LIBRARY_CHANNELS_DIR/<name>.py` (default `~/.config/alta/library-channels.d/`) | Your own stores and accounts. Never committed here. |

A private connector is loaded only when:
- the file name is lowercase snake_case and not the name of a core channel;
- the file is owned by you and not group/world-writable (`chmod 600` or `644`);
- its name is listed in `enabled:` in the config.

Start with `library-fetch new-connector <name>` (free, from `library_fetch/templates/connectors/local_folder.py`) or `library-fetch new-connector <name> --paid` (from `library_fetch/templates/connectors/demo_store.py`). The file lands in your private connectors dir with mode 600.

## 2. The interface

```python
from library_fetch.channels.base import BaseChannel, cand, download, copy_in, get_json, http_get, score, is_isbn

class Channel(BaseChannel):
    name = "my_store"            # == file name, lowercase snake_case
    legal_note = "What this connector fetches."   # optional, shown by `library-fetch channels`; not checked by the contract
    network = True               # False if it never touches the network

    def available(self) -> tuple[bool, str]: ...
    def health(self) -> tuple[bool, str]: ...          # optional, default = available()
    def search(self, query: str) -> list[dict]: ...
    def fetch(self, candidate: dict, dest: str) -> str: ...
    def from_id(self, candidate_id: str) -> dict | None: ...                 # optional
    def purchase(self, candidate: dict, dest: str, max_price: dict) -> dict: ...   # paid connectors only
```

The constructor is inherited: `Channel(cfg, library)`.
- `self.cfg` is this connector's section of the config file (`my_store: {...}`), or `{}`.
- `self.library` is the library root.

### 2.1 `available() -> (ok, reason)`

This is an offline readiness check: is the config present, does the folder exist, can the secret be found by its name? **No network.** It runs before every search. When it returns `False`, the connector is skipped with the reason you gave.

### 2.2 `health() -> (ok, reason)`

This is a light network probe: one cheap request. Only `library-fetch channels` calls it.

### 2.3 `search(query) -> [candidate]`

**Input:** `query` is free text, usually `"<title> <author>"`, or a bare ISBN-10/13. Use `is_isbn(query)` to tell them apart.

**Output:** a list of candidate dicts, always built with `cand()`:

```python
cand(channel=self.name, native_id="12345", title="...", author="...", year=2019,
     fmt="epub",                  # pdf | epub | txt
     licence="CC-BY 4.0",         # the licence text or right you rely on; mandatory when downloadable
     url="https://...",           # origin, recorded in source.json
     confidence=0.0..1.0,         # how well it matches the query; score(query, title, author) is fine
     downloadable=True,           # False for metadata only, lending, unclear licence
     note="",                     # short human hint, e.g. why it is not downloadable
     price=None)                  # paid connectors: {"amount": 12.99, "currency": "EUR"}
```

The resulting dict looks like this:

```json
{"id": "my_store:12345", "channel": "my_store", "title": "...", "author": "...", "year": 2019,
 "format": "epub", "licence": "CC-BY 4.0", "url": "https://...", "confidence": 0.83,
 "downloadable": true, "note": ""}
```

Paid candidates also carry `"price": {"amount": 12.99, "currency": "EUR"}` and `"requires_purchase": true`.

Rules:
- `id` must be `<name>:<native_id>`. The core finds your connector from that prefix.
- Return candidates you can't download too, with `downloadable=False` and a `note`. They are useful as metadata.
- Raise on a hard error. The core prints `WARN <name>: search failed` and continues with the other connectors.
- For multi-source connectors, put per-source errors in `self.errors` (a list of strings) instead of raising.

### 2.4 `fetch(candidate, dest) -> path`

**Input:**
- the candidate dict you returned from `search`, as resolved from the cache, an ISBN, or `from_id`;
- `dest`, the target folder `<library>/_sources/<slug>/`, which may not exist yet.

**Output:** the absolute path of **one** file written inside `dest`.

Rules:
- Use `download(url, dest, filename)`. It is size-capped at 300 MB, writes atomically and sanitises the file name. For local files, use `copy_in(src, dest)`.
- Write nothing outside `dest`. Never unpack archives into it, and never execute anything you download.
- The core then checks the file and **deletes it** if it is HTML or unknown. A DRM store format or an EPUB with `META-INF/encryption.xml` is kept as-is and flagged `drm: true` in `source.json` (usable on a reader device, never decrypted, no chapters). `drm: true` means *treated as protected*: it is set from the file extension (`.azw`, `.azw3`, `.kfx`, `.mobi`, ...) or the presence of `encryption.xml`, not by inspecting the encryption, so a DRM-free personal `.mobi` is flagged too. It then writes `source.json`.

### 2.5 `from_id(candidate_id) -> candidate | None` (optional)

This lets `library-fetch get <id>` work without a prior `search`, for example when an agent stored the id earlier.

### 2.6 `purchase(candidate, dest, max_price) -> receipt` (paid connectors)

See section 4.

## 3. Config and secrets

```yaml
# $ALTA_LIBRARY_CONFIG (default ~/.config/alta/library-channels.yaml)
enabled: [inbox, gutenberg, open_access, my_store]   # order = search order
my_store:
  api_key_env: MY_STORE_API_KEY          # name of an env var, or
  api_key_keychain: my-store-api         # name of a macOS Keychain item
purchase:
  monthly_cap: {amount: 30, currency: EUR}   # required before any buy
```

- Store secrets **by name only**. `library-fetch check` fails on any key ending in `api_key`, `token`, `password` or `secret` that holds a value.
- Read the secret inside the connector: `os.environ[self.cfg["api_key_env"]]`, or `security find-generic-password -s <name> -w` on macOS, or an OpenClaw SecretRef.
- `available()` should say which secret is missing, not what it contains.

## 4. Paid connectors (for example, buying a book automatically)

A paid connector returns candidates with a `price` and implements `purchase()`. The core splits responsibilities so that a buggy or hostile connector can't overspend:

| Step | Who |
|---|---|
| Quote the price in `search` (`price=...`) | connector |
| Force `requires_purchase=True` when a price is set | core |
| `get` refuses every paid candidate | core |
| `buy` requires `--max <amount> <CURRENCY>` and `purchase.monthly_cap` in config | core |
| Refuse on currency mismatch, quoted price > max, or month total + price > cap | core |
| Log `attempt`, then `bought`, `refused` (nothing was paid) or `unknown`, to `$ALTA_LIBRARY_STATE/spend.jsonl` | core |
| Count in the monthly cap what was bought, and the quoted price of each purchase whose end is not known | core |
| **Raise `NotBought` when it is sure nothing was paid**; any other error (a timeout after the order) is `unknown` | connector, inside `purchase()` |
| **Re-quote the live price and abort if it exceeds `max_price`** | connector, inside `purchase()` |
| Place **one** order, download **one** file into `dest` | connector |
| Return `{"file", "order_id", "amount", "currency"}` | connector |
| Warn if the receipt amount exceeds `--max` or is in another currency; file it with `order_id` and `paid` in `source.json` | core |
| **Human approval of every `library-fetch buy` command** | agent runtime (exec approval policy) |

Approval belongs to the runtime. In OpenClaw, set the exec approval policy so that any command matching `library-fetch buy*` asks the owner, while `search`, `get` and `buy --dry-run` stay free. An agent may propose a buy with `--dry-run`. It must never complete one alone, even if it passes `--max` itself.

### What to buy, and how

- **Prefer an official API or a documented download endpoint.** Automating a store's web checkout with a scripted browser often breaks its terms of service and is fragile. If a store offers no API, a semi-automatic flow is still useful: the connector quotes and returns a candidate, the human buys, and the file is dropped into `inbox/`, where the `inbox` channel picks it up.

The full mock flow is in `library_fetch/templates/connectors/demo_store.py`. Copy it, then replace the three marked parts (search, live quote, order and download).

## 5. Test your connector

```bash
# static contract, no network
library-fetch contract path/to/my_store.py
# real search + validation of every candidate (uses the my_store: section of your config)
library-fetch contract path/to/my_store.py --live --query "thinking in systems meadows"
# also fetch the first free candidate into a temp dir and check the file
library-fetch contract path/to/my_store.py --live --query "..." --fetch
# then enable it and try the real flow in a throwaway library
export ALTA_LIBRARY_ROOT=/tmp/lib-test ALTA_LIBRARY_STATE=/tmp/lib-state
library-fetch check && library-fetch channels
library-fetch search "..." --channel my_store
library-fetch get my_store:<id> --topic test --dry-run
library-fetch buy my_store:<id> --topic test --max 15 EUR --dry-run      # paid connectors
```

The contract checks:
- the file name, `Channel` subclassing `BaseChannel`, `name` equal to the file name, and `network` (`legal_note` is optional and not checked);
- that the methods exist, that `fetch` is implemented, and the `purchase` signature;
- `available()` types;
- every candidate's keys and types, the id prefix, confidence in 0..1, the price shape and `requires_purchase`, and a licence on every downloadable candidate;
- with `--fetch`: the returned path is inside `dest`, the file is a real book, and nothing is written outside.

A core connector also needs an offline unit test in `library_fetch/selftest.py` with the network mocked (see `t_gutenberg` for the pattern), and must pass `python -m unittest discover tests`.

## 6. Checklist before enabling or opening a PR

- [ ] `library-fetch contract <file> --live --query ... [--fetch]` passes.
- [ ] No secret, account email, device id or personal path in the file. Secrets are referenced by name only.
- [ ] `available()` makes no network call. `fetch()` writes one file inside `dest` only.
- [ ] Paid: `purchase()` re-quotes and aborts above `max_price`; one order per call; buy is gated by approval in your runtime.
- [ ] Core only: added to `ALL` in `channels/__init__.py`, has a selftest, and its hosts are in `external.services` (`book-sources`) of `modules/library/chart.json`.
