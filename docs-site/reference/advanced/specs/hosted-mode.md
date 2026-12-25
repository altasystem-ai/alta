---
title: "Modes, capabilities, sandbox"
type: "reference"
---

# Modes, capabilities, sandbox

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/hosted-mode.md"><code>docs/standards/hosted-mode.md</code></a> · <code>npm run docs:gen</code></p>

Tests: [`tests/runs.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/runs.test.ts).

Status: **alpha**. This format can still change before its 1.0; a change follows the versioning rules of the project and is announced in the changelog.

## Modes ([`server/lib/mode.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/mode.mjs))

One switch: `--hosted` or `ALTA_MODE=hosted`. No other "cloud" branch outside [`server/routes/host.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/host.mjs) and
[`client/features/hosted/`](https://github.com/altasystem-ai/alta/tree/main/client/features/hosted).

| | Local | Hosted |
|---|---|---|
| Listen | 127.0.0.1 | `ALTA_BIND` (the VM's private address) |
| Auth | `X-Alta-Token` (random, once by the URL) | `X-Alta-Auth` signed by the gateway, no token in the browser |
| Origin | the local origin | `ALTA_PUBLIC_ORIGIN` (https), and `Host` must be its host |
| `Host` (`describeHost()`) | `{ os, arch, mode: "local", has: [gui, audio, keychain, terminal, …], machine }` | `{ os: "linux", mode: "hosted", has: [], machine }` (overrides: `ALTA_HOST_HAS`, `ALTA_HOST_MACHINE`; `machine`: [resources](resources)) |

Signature: `X-Alta-Auth: v1.<unix seconds>.<hex HMAC-SHA256(ALTA_HOST_SECRET, "<s>\n<METHOD>\n<path+query>")>`,
valid ±60 s, on every request. `ALTA_HOST_SECRET` is at least 32 characters. `modeProblems()` lists what is
missing; the server exits 2 if anything is. Helpers: `sign`, `signedOk`, `hostOk`, `originOk`, `describeHost`.

`describeHost()` adds, in hosted mode only, `tier` from `ALTA_TIER` (`free` or `paid`; set by the host,
refreshed through `/api/host`) and, in both modes, `axis` from `ALTA_AXIS` (`^[a-z][a-z0-9-]{0,31}$`, else
ignored), `arm` from `ALTA_ARM` (same shape) and `item` from `ALTA_ITEM` (`^[a-z0-9][a-z0-9-]{0,47}$`). The host
sets all three when it gives a machine its identity ([alta-control-0.1](alta-control-0.1)). A hosted server proves `core.arrive` ([`server/checks/proven.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/checks/proven.mjs)).

Routes of a hosted machine toward its control plane ([`server/routes/host.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/host.mjs), through the host agent on 127.0.0.1,
which adds the VM's own secret; in local mode they send nothing):

| Route | What |
|---|---|
| `GET /api/host` | `{ mode, tier, endsAt, energy }`: the end of a free machine and the LLM energy left |
| `POST /api/host/events` | `{ type, value?, detail? }`: the funnel, no content; the types are the served app's (its routes name them) |
| `GET /api/host/plans` | the paid plans a free machine can become (sizes, monthly prices, what each runs) |
| `POST /api/host/checkout` | `{ plan }` → `{ url }`: the payment provider's page for this machine. The card is typed there only, never in the app; the machine becomes paid only by the provider's signed webhook, on the same VM (bigger, no end). |
| `GET /api/host/browser` | `{ ui }`: where the agent's own browser is shown live (`/browser/`, same origin, served by the VM's front), or `null` (local mode, or no browser) |
| `POST /api/host/browser/open` | `{ url }`: opens an `https` page in that browser, in front. No credentials in the address, no local or private host. The owner signs in on the site themselves, in the live view: what they type goes to the site, never through the app or its server, and the session stays in the machine's volume (`/data/browser`). OpenClaw attaches to the same browser (`browser.cdpUrl`, `attachOnly`), so the agent works with the sites the owner signed in to. |

The checkout route needs no capability: it moves no money, it only opens the provider's page (`pay` stays for
executors that would pay from a page).

The client reads `?host=local|hosted|hosted-paid` and `?axis=<id>` only when the machine served is the demo state (or
there is no server): they replace the host shown (never the capabilities or the authentication). On a real machine they
are ignored.

## Capabilities ([`server/lib/caps.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/caps.mjs))

`ask`, `install`, `setup`, `forge`, `pay`, `repair`, `flows`, `projects` (a project's team started on a request, `project.run`; never on a hosted machine), `phone-files` (a phone linked to adb and files put in its gallery, `phone.link` and `phone.push`, RFC 0036 §7; never on a hosted machine), turned on by `--allow-<cap>`. Hosted opens `ask` and `install` by default
(`--no-ask`, `--no-install` to close). `pay` stays off everywhere until decision P3. `GET /api/runs` gives each executor's `capOn`.
A route or executor whose capability is off answers 403 `{ error: "turned off", cap, flag }` (`turnedOff` of
[`server/lib/caps.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/caps.mjs); `flag` is the one to use), never a word of "this version cannot" (runs-routes-checks.md, "Run
engine").

A demo (`--demo`) has no capability, whatever its flags: its machine is invented, the programs an action would run are
the owner's. It answers `{ error: "turned off", cap, demo: true }`. Only the sandbox (below) keeps the flags of a demo,
since every program is a fake there.

## Sandbox ([`server/lib/sandbox.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/sandbox.mjs))

`ALTA_SANDBOX=1` (every test): `assertSandbox(home)` refuses a home outside the temporary directory or equal to
the real home, and `bins` refuses any program outside [`tests/fakes/`](https://github.com/altasystem-ai/alta/tree/main/tests/fakes). No test reads the real home or calls the real
`openclaw`.
