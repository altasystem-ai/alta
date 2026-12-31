---
title: "alta.devices/0.1: the devices paired with a server"
type: "reference"
---

# alta.devices/0.1: the devices paired with a server

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-devices-0.1.md"><code>docs/standards/alta-devices-0.1.md</code></a> · <code>npm run docs:gen</code></p>

Status: **alpha**. Code: [`server/devices/store.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/devices/store.mjs), [`server/devices/events.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/devices/events.mjs),
[`server/devices/index.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/devices/index.mjs), [`server/routes/devices.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/devices.mjs). Tests:
[`tests/devices.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/devices.test.ts). Proposal: RFC 0098 (`rfcs/0098-paired-devices.md`).

## 1. The origin

`--device-origin <https origin>` (or `ALTA_DEVICE_ORIGIN`) names the address devices come through: a proxy of the
owner's private network that ends TLS and passes requests to the loopback with their `Host`. A malformed value stops
the start. Without one, no device can pair. A demo server and a hosted one ignore it.

On that host only the paths of section 3 answer.

## 2. The owner's side

```
GET  /api/devices              200 { origin: string | null, devices: Device[] }
POST /api/devices/pairings     201 { origin, code, expiresAt }     409 { error: "unsupported" } without an origin
POST /api/devices/<id>/revoke  200 { ok: true }                    404
Device { id, name, platform: "android" | "ios" | "web" | "desktop", at: ISO date }
```

A code works once, for five minutes, and is forgotten when the server stops. Five wait at most; 32 devices at most.

## 3. The device's side

```
POST /device/pair   { code, name, platform }          201 { device, token }   403 { error: "code" }
GET  /device/me     Authorization: Bearer <token>     200 { device }          401 { error: "device" }
GET  /device/events Authorization: Bearer <token>     200 text/event-stream (section 5)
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

The list of events is closed. An event names what changed and carries no content of it: the device reads it with its
own request. An event may arrive twice, never with another id. Events are kept 30 days, 10,000 at most, in
`~/.local/state/alta/device-events.jsonl` (mode 600). A comment line goes out every 25 seconds. Four streams per device
at most: a fifth ends the oldest. A withdrawn device's streams end at once.
