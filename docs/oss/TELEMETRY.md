# Telemetry

**Decided on 2026-12-06: optional and minimal.** Off until the person answers, never on by itself, a closed list of
events, no identifier of the person or the machine. The decision is recorded in
[DECISIONS.md](DECISIONS.md#d10-telemetry). Any change to this page goes through an issue and the owner.

## When anything is sent

Only when **all** of these hold:

1. **The person said yes.** Until they answer, nothing is sent. Skipping the question is not a yes.
2. **`DO_NOT_TRACK` is not set.** `DO_NOT_TRACK=1` (any value but empty, `0` or `false`) turns telemetry off,
   whatever the answer.
3. **A project key is configured** in the build or on the machine: the environment variable `ALTA_TELEMETRY_KEY`, or
   `projectKey` in `~/.config/alta/telemetry.json`. No key is committed in the repository; without one, nothing is
   sent, even after a yes. (No PostHog project exists yet.)
4. **The event is in the closed list below.**

## What is sent

One HTTPS `POST` per event, to PostHog's EU host (`https://eu.i.posthog.com`, path `/i/v0/e/`), with exactly these
fields:

| Field | Value |
|---|---|
| `api_key` | the project key (identifies the Alta project at PostHog, not the person) |
| `event` | one of the closed list |
| `distinct_id` | a random install id (a UUID), made on this machine when the person says yes, dropped when they say no |
| `timestamp` | the day only (`YYYY-MM-DDT00:00:00.000Z`), no time of day |
| `properties.app` | `cli` or `server` |
| `properties.version` | the version of the app or the CLI |
| `properties.os` | the OS family: `macos`, `linux`, `windows` or `other` |
| `properties.locality` | only for `chart.installed`: `local`, `local-first` or `cloud` |
| `properties.$geoip_disable`, `properties.$process_person_profile` | `true` and `false`: PostHog makes no location lookup and no person profile |

The closed list of events:

| Event | When | Extra field |
|---|---|---|
| `install.completed` | the base install or the Alta OS install finished well (a run of `setup.base` or `setup.alta-os`) | none |
| `quest.completed` | the game reports a finished quest | none (never which quest) |
| `chart.installed` | a chart was installed through the machine's server (the game or `alta install`) | `locality` |

Never sent: a chart id (Alta's or a third party's), a quest id, a path, a file name, a person's or a machine's name,
a prompt, a message, a value, a secret, a token, an error text. Any other property is dropped by the client before
sending (`core/telemetry/telemetry.ts`, tested in `tests/telemetry.test.ts`).

**IP addresses**: a request necessarily reaches PostHog from an address. The client asks PostHog not to look it up
(`$geoip_disable`), and the PostHog project must have "Discard client IP data" turned on before a key is configured,
so that no address is stored.

## How to turn it on or off

- **The game** (the question is designed, not built yet; the server side is ready): one question during the onboarding, "Yes" focused by default (Enter answers yes), "No" one key away.
  It is an explicit answer, not a pre-ticked box. Skipped, nothing is sent. Changeable later in the game's settings.
  The server keeps the answer and exposes it at `GET` and `POST /api/telemetry`. A demo (`--demo`) neither reads nor changes it, and counts nothing.
- **The CLI**: `alta telemetry on`, `alta telemetry off`, `alta telemetry status` (`--json` for scripts). The first
  interactive run of `alta` (a person at a terminal) asks once, Enter answers yes. A run that is not interactive (no
  terminal, `CI` set, `DO_NOT_TRACK` set) never asks and stays off.
- **Anywhere**: `DO_NOT_TRACK=1` in the environment wins over every answer.

The answer lives in `~/.config/alta/telemetry.json` (mode 0600), shared by the CLI and the machine's server. Saying
no removes the install id from that file.

## What stays as before

- The `alta` CLI makes no other request than the ones the person types a command for (adding or updating a chart
  repository, pulling a chart). No update check, no crash reports.
- The local server and the game send nothing else to Alta. The other outgoing requests are the ones the owner agreed to
  (an executor that installs something, an agent the owner asked to message, a model call with the owner's own key), the
  index of a charts repository, and the list of releases on GitHub, which the Mac app reads to offer its own update.
- The docs site sets no analytics cookie (to keep true when it is deployed).
- Downloads and interest are still read where they already exist: release counters, npm statistics, stars and issues.

## Code

- `core/telemetry/telemetry.ts`: the only network code of telemetry, the closed list, the answer file.
- `tools/cli/src/telemetry.ts`: `alta telemetry` and the question of the first interactive run.
- `server/lib/telemetry.mjs`, `server/routes/telemetry.mjs`: the server's counts and the owner's answer.
