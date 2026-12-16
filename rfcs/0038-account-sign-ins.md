# RFC 0038: The sign-ins of a machine: what a chart asks, their state, renewing them

| | |
|---|---|
| State | accepted |
| Format | `alta.system/1` (`connections[].signins`, new); `alta.spaces/0.1` (a site's `expires`, new); the closed lists of checks (`browser`, new) and executors (`browser.signin`, new); the plan (a site of a browser need signed in by `browser.signin` when its browser is the agent's own) |
| Issue | none (asked by the owner on 2026-12-16) |
| Authors | the maintainers |

## Problem

A chart already says what it must be signed in to, in three places of `alta.chart/0.1`:

- a **need** bound to a provider of the table whose row has sign-ins (Claude, ChatGPT, Gemini, Telegram, Slack, ...);
- its own **`signins`** (`connector.connect` for Google, `tablet.pair` for a reMarkable, `signin.cli` for a tool);
- a **browser need's `sites`**, the sites where the agent must be signed in, for services that have no API.

Once installed, nothing shows these sign-ins for the machine, and none can be renewed from the app:

- **No state.** A sign-in is a step of an install. After it, the owner cannot see that Google refused a token, that a
  site's session ends next week, or which sign-in a broken agent waits on. A Google token revoked by the owner,
  or a Claude session logged out, shows only as a degraded proof somewhere in a chart's page.
- **No renewal.** Signing in again means finding the chart, its install, the step, and knowing that playing it again
  is safe.
- **A site is the owner's word.** A site of a browser need is a manual step ("sign in, then mark it done"): nothing
  opens the agent's browser on the site, nothing reads afterwards whether the browser keeps a session, and the
  spaces file's `sites` (when a site was signed in) is written by nobody.
- **Google is one account with services.** Gmail and Calendar are its first two; Search Console and Analytics are
  read-only services of the same account (`alta-google connect --search-console --analytics`). The executor and the
  check do not know them, so a chart cannot ask for them, and a page cannot say which ones the account has.

## Proposal

### 1. What a chart asks: unchanged fields

A chart keeps saying what it must be signed in to with the fields it has (a need, its `signins`, a browser need's
`sites`). No new field: what is new is what the machine does with them.

- **Google services.** Search Console and Analytics are read-only services of the Google account, asked by the
  executor `connector.connect` (`services: "search-console" | "search-console-analytics"`) and proven by the check
  `account` (scopes `search_console`, `analytics`, beside `gmail` and `calendar`): a chart asks for them in its own
  `signins` and requires the connector chart `google` (marketing-machine does, for its SEO audit). Those values are
  added by their own change; this RFC only lists the sign-in among the account's.
- **A browser account.** A chart that drives a site with no API lists it in its browser need's `sites`, as before.

### 2. A site signed in for real: `browser.signin` and the check `browser`

- **The executor `browser.signin { site }`** (capability `setup`, macOS, never hosted; executor of the runtime
  adapter, which owns the agent's browser). For the runtime OpenClaw: the agent's browser is its managed profile
  (`openclaw`, an isolated Chrome profile under `~/.openclaw/browser/openclaw/user-data`). The run stops that
  browser if it runs (`openclaw browser --browser-profile openclaw stop`), opens the site in a visible window of the
  same Chrome on the same profile, and waits until the owner quits that window (15 minutes at most). The password,
  the code, the passkey go to the site only; the run reads nothing typed. Then it reads the session (below) and
  says how long the browser keeps it. The agent's browser starts again on its own, headless, at its next use. The
  plan card says all of this. Undo: none (signing out is done on the site).
- **The check `browser { site }`** (read-only). It reads the cookies database of the agent's browser profile,
  read only, and only three columns: the host, whether a cookie persists, when it expires. Never a cookie's value,
  never its name in a result. It passes when the browser keeps at least one persistent, unexpired cookie for the site
  or a parent domain of it; its detail says until when (the latest expiry). It cannot prove the site still accepts
  the session (a site may end a session before its cookie expires): the words say "kept until", never "valid until".
- **The plan.** A site of a browser need bound to the agent's own browser (`agent-chrome`) is no longer a manual
  step: its step `signin-need-<need>-site-<n>` runs `browser.signin { site }`, proven by `browser { site }`. With
  the server's browser (`vm-chromium`) or the owner's own Chrome (`owner-chrome`), the step stays manual (the owner's
  word): nothing of this version reads those.
- **The record.** After a run that passes, the server writes the site in its space (`sites: [{ host, at, expires? }]`,
  `alta.spaces/0.1` §3): `at` when it was signed in, `expires` what the check read. The file holds no session.

In this version the agent's browser is one profile per machine: a site signed in for one space is signed in for
the agents of every space that use the agent's browser. A profile per space is a later RFC.

### 3. The sign-ins in the machine's document: `connections[].signins`

Each connection of `alta.system/1` (RFC 0031 §4) gains the sign-ins that keep it:

```
signins?: [ {
  id: string                     the step: signin-need-claude, signin-google, signin-need-browser-site-1
  title: Text                    Claude · Google: Search Console · www.instagram.com
  state: "ok" | "expiring" | "expired" | "missing" | "unknown"
  at?: ISO date                  when it was last done (its condition's `since` once Ready)
  expires?: ISO date             when the session ends, when its proof can tell (a site)
  renew?: { chart, space, step } the instance and the step a page opens to sign in again (`#setup/<chart>/<step>`)
} ]                              1 to 16, in the order of the steps
```

The server builds them (`signinRows`, `core/system/signins.ts`, pure) from what it already reads:

| From | Rows |
|---|---|
| a provider's connection | its row's sign-ins, through the first instance bound to it (by id) |
| a connector chart's connection | its own `signins` steps, through its instance; and the `signins` of any other installed chart that run `connector.connect` with the connector's `id` (the Search Console of an SEO chart is a sign-in of the Google account), through that chart's instance |
| a space's sites | one per site of the space's `sites`, through the first instance of the space whose browser need lists it |

`state`: `ok` when the step's condition is `Ready` and its session does not end within 7 days, `expiring` when it
does, `expired` when it ended (its `expires` passed) or its proof fails after it was Ready (`Drifted`), `missing`
when never done (`NeedsInput`, `Planned`, `Blocked` on a sign-in, or no condition), `unknown` otherwise. A sign-in
whose instance was removed is not listed; a chart's own sign-in that is none of these (a tool of one chart) is
listed under no connection in this version.

`renew` is given whenever a step of the instance can be played again: a page opens Setup on it, which plays the
same plan card (the executor's own) as the first time. For a provider of the table, the step of the first instance
bound to it; one renewal serves every instance bound to the same provider (one Claude session per machine).

### 4. A page

System › Accounts and System › Sources show, under each connection, its sign-ins: the title, the state in one word,
the date ("since 3 Dec", "kept until 9 Jan", "ended 2 Jan") and one button, "Sign in" for a missing one, "Renew"
for the others. A page never computes a state or a date: it reads `signins`.

A button "Check sign-ins" asks the server to read every proof again: `POST /api/system/signins/check` (no
capability, it only reads), which reads them, writes the document and answers `{ read, written }`. Otherwise a proof
is read at most once every 30 minutes, when the document is written.

## 5. Amendment (2026-12-16): accounts are what asks a sign-in, a sign-in is played alone

Seen on a real machine: System › Accounts listed a local model and a dedicated database as accounts, offered no way
to connect an account no chart uses yet, and Renew opened the install of the chart that uses a connection, where
the sign-in step is often not placed (the account was already connected when it was installed): "nothing to resume".

- **A fourth kind of connection, `machine`.** A provider that runs on the machine (`local`: a local model, Ollama, a
  database, even the Postgres already there that asks a password, a dedicated browser, a local voice or
  transcription) is a part of the machine, not an account (`providerConnection`); a connector chart that puts a
  provider of the table on the machine is in that provider's section, whatever its `connects` says. Each part the
  machine can carry is listed, used or not, on the Machine page with the defaults that name one: Use (the default of
  its kind changes), Manage or Add (its chart), Renew (its sign-in). Accounts lists only what runs elsewhere.
- **Every account is read for the machine.** The proof of each account's sign-in is read whether a chart uses it or
  not, under `provider/<id>#<step>`; an account signed in and used by none is `connected`, set up by the owner.
  Every account lists its sign-ins, connected or not. One row per sign-in: the OpenAI key is one account.
- **`renew` is the sign-in's own action**: `{ use, args }`, the executor and arguments the install's step runs
  (`signin.cli`, `signin.refresh`, `connector.connect`, `browser.signin`). A page plays it alone, with its plan card,
  the owner's agreement and its proof: Connect on an available account, Renew on a sign-in. No chart, no step. A
  channel's sign-ins carry none: its own page signs it in.
- The same sign-in asked by a chart in two spaces is listed once.

## Alternatives

- **A new chart field `accounts`.** Rejected: the three places a chart already says what it signs in to cover OAuth
  services, tools and sites. A fourth would say the same thing twice.
- **Open the site through the runtime's browser tool** (`openclaw browser open`, headed by a config change).
  Rejected for now: it rewrites the runtime's settings (`browser.headless`) for every later use, and nothing says
  when the owner is done. Quitting the window is a clear end.
- **Import the owner's Chrome cookies** (`openclaw browser import-profile`). Rejected as a default: it copies every
  session of a domain from the owner's own browser, behind a Keychain prompt; signing in in the agent's own window
  gives the agent only what the owner chose. It stays possible by hand.
- **Read a session's validity on the site** (open the site headless, look for a sign-in form). Rejected: not
  read-only (it may refresh or end a session), and site-specific.

## Open questions

- A browser profile per space (the study of a runtime per space, 2026-12-16).
- Expiry of an OAuth token: Google gives none for a refresh token; a revoked one shows only when the live check
  fails (`expired`).

A channel follows the same rule for the sign-in that connects it (its first, with a proof): the server reads it once
for the machine, used or not, under `provider/<id>#<step>`. A channel bound by none whose account the machine holds is
`connected`, set up by the `owner`, used by none: it is never said "not connected" while the runtime holds its account.
