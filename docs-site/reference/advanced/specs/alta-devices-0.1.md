---
title: "alta.devices/0.1: the devices paired with a server"
type: "reference"
---

# alta.devices/0.1: the devices paired with a server

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-devices-0.1.md"><code>docs/standards/alta-devices-0.1.md</code></a> · <code>npm run docs:gen</code></p>

Status: **alpha**. Code: [`server/devices/store.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/devices/store.mjs), [`server/devices/events.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/devices/events.mjs),
[`server/devices/actions.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/devices/actions.mjs), [`server/devices/decisions.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/devices/decisions.mjs), [`server/devices/index.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/devices/index.mjs), [`server/routes/devices.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/devices.mjs). Tests:
[`tests/devices.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/devices.test.ts). Proposal: RFC 0098 (`rfcs/0098-paired-devices.md`).

## 1. The origin

`--device-origin <https origin>` (or `ALTA_DEVICE_ORIGIN`) names the address devices come through: a proxy of the
owner's private network that ends TLS and passes requests to the loopback with their `Host`. A malformed value stops
the start. A demo server and a hosted one ignore it.

When none is given, the owner opens the access from the page: the executor `devices.access { state: "on" | "off" }`
([runs-routes-checks](runs-routes-checks)) puts one address in Tailscale's table and keeps it with the port it leads
to, in `~/.local/state/alta/device-access.json` (mode 600). It holds for a server on that port only. With no address,
no device can pair and none gets an answer.

On that host only the paths of section 3 answer.

## 2. The owner's side

```
GET  /api/devices              200 { origin: string | null, canSet: boolean, devices: Device[] }
POST /api/devices/pairings     201 { origin, code, expiresAt }     409 { error: "unsupported" } without an origin
POST /api/devices/<id>/revoke  200 { ok: true }                    404
Device { id, name, platform: "android" | "ios" | "web" | "desktop", at: ISO date }
```

`canSet`: the page can open and close the access here (`devices.access`).

A code works once, for five minutes, and is forgotten when the server stops. Five wait at most; 32 devices at most.

## 3. The device's side

```
POST /device/pair   { code, name, platform }          201 { device, token }   403 { error: "code" }
GET  /device/me     Authorization: Bearer <token>     200 { device }          401 { error: "device" }
GET  /device/events Authorization: Bearer <token>     200 text/event-stream (section 5)
GET  /device/decisions, GET /device/decisions/item, POST /device/actions    the same header (section 6)
```

The token is given once. The device keeps it in its system's secure store.

## 4. On the machine

`~/.local/state/alta/devices.json`, mode 600: each device and the SHA-256 of its token, never the token. A file that
cannot be read refuses every device and is never replaced.

## 5. The events

A stream of Server-Sent Events. Each one has an id, `<log>-<n>`, whose number goes up by one. The device keeps the id of
the last event it has dealt with and sends it back as `Last-Event-ID`: it receives what it missed, in order, then what
happens.

| Event | Data | Says |
|---|---|---|
| `reset` | `{}` | the server cannot tell what was missed (no id given, or one too old): read everything again, then take up from this event's id |
| `device.paired`, `device.revoked` | `{ at, device }` | the list of devices changed |
| `decisions.changed` | `{ at }` | a decision opened or closed |

The list of events is closed. An event names what changed and carries no content of it: the device reads it with its
own request. An event may arrive twice, never with another id. Events are kept 30 days, 10,000 at most, in
`~/.local/state/alta/device-events.jsonl` (mode 600). A comment line goes out every 25 seconds. Four streams per device
at most: a fifth ends the oldest. A withdrawn device's streams end at once.

## 6. The decisions, and actions that run once

```
GET  /device/decisions                 200 { at, open: Decision[], waiting }     alta-decisions-0.1 §1
GET  /device/decisions/item?id=<id>    200 { decision, shows: Shown[], whole, seen, unlock }   404
GET  /device/decisions/picture?id=<id>&path=<path>&seen=<seen>    200 the picture   404   409 Changed
POST /device/actions { key, action, input }
Shown { name, text } | { name, path, size, text, truncated? } | { name, path, size?, binary: true, image? }
```

A device answers the reviews of flows (`ask: "review"`); every other decision is read there and answered on the page.

- `shows` is what the review's step reads: the texts given at the start of the run and the files, 20 at most. `whole`
  is false when a part is neither text nor a picture, is cut, or is left out.
- `image` is the type of a picture (PNG, JPEG or WebP, 8 MB at most, known by its first bytes): the device gets it at
  `/device/decisions/picture`.
- `unlock` is `each` when the run goes on, before the next person, into a step that may send something out or spend, or
  that does not say: the device then asks for its owner again (a fingerprint, the phone's code) before a yes. Else
  `open`: what opened the app is enough. The device holds this rule, not the server.
- `seen` is a digest of all of it. The answer sends it back, so that a yes is given to what was read.

`decision.review`, input `{ id, decision: "yes" | "no", seen, comment? }`, needs the capability `flows`. It answers
`{ ok: true, id, decision }`, or 409 with a `reason`: `NotOpen`, `Changed` (read it again), `Unseen` (a yes while
`whole` is false: it is given on the page). It is recorded as the owner's.

**Once.** `key` is 22 to 64 characters the device draws at random for each press, and sends again until it has an
answer. The machine keeps the key before it acts and the answer after:

- the same key and the same content: the same answer, and nothing is done;
- the same key with other content: 422, `KeyReused`;
- a key kept with no answer, because the machine stopped while it acted: 409, `ToCheck`. Nothing is tried again: the
  device reads the state and shows it.

Keys are kept 30 days, per device, in `~/.local/state/alta/device-actions/` (mode 600). A device drops a press it could
not send for 7 days, and says so.
