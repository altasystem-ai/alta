---
title: "alta.control/0.1: what the open server expects from a host"
type: "reference"
---

# alta.control/0.1: what the open server expects from a host

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-control-0.1.md"><code>docs/standards/alta-control-0.1.md</code></a> · <code>npm run docs:gen</code></p>

Code: [`server/lib/mode.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/mode.mjs) (signed header, origin), [`server/routes/host.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/host.mjs) (the host routes). Tests:
[`tests/runs.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/runs.test.ts). The control plane that runs Alta's own hosted worlds is not part of this repository; this page
says only what any host must provide for the open server to run in hosted mode.

Status: **alpha**. This format can still change before its 1.0; a change follows the versioning rules of the project and is announced in the changelog.

## What the server needs

Started with `--hosted` (or `WORLD_MODE=hosted`), the server refuses to start (exit 2) unless the host gives it the
last two variables below:

| Variable | What |
|---|---|
| `WORLD_BIND` | the private address it listens on (default `0.0.0.0`); only the host's gateway should reach it |
| `WORLD_HOST_SECRET` | a secret of this world, at least 32 characters, shared with the gateway only |
| `WORLD_PUBLIC_ORIGIN` | the public `https` origin of the world; `Origin` and `Host` of every request must match it |

The full rules of both modes are in [hosted-mode](hosted-mode).

## The signed header

The host's gateway signs every request it forwards:

`X-World-Auth: v1.<unix seconds>.<hex HMAC-SHA256(WORLD_HOST_SECRET, "<seconds>\n<METHOD>\n<path with query>")>`

valid ±60 s. `sign()` in [`server/lib/mode.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/mode.mjs) is the reference implementation; `signedOk()` is the check. No token
reaches the browser in hosted mode.

## The world agent (optional)

A host may run an agent next to the server, on `127.0.0.1`, to tell the page about the world's lease. The server
reaches it only through two variables, and only when each is an `http://127.0.0.1:<port>/<word>` address:

| Variable | Used by | What the agent answers |
|---|---|---|
| `ALTA_LEASE_URL` | `GET /api/host` | `{ tier: "free" \| "paid", expiresAt?, energy?: { left } }` |
| `ALTA_EVENTS_URL` | `POST /api/host/events`, and its siblings `/plans` and `/checkout` on the same port | accepts `{ type, value?, detail? }` events (a closed list, no content); lists plans; returns a payment page address |

Without an agent the routes answer as in local mode: `{ mode: "hosted" }`, no plans, no checkout. The agent adds its
own credentials toward the host; the server never holds them.

`WORLD_TIER`, `WORLD_AXIS`, `WORLD_ARM` and `WORLD_ITEM` may be set by the host to describe the world
(`describeHost()`, see [hosted-mode](hosted-mode)).
