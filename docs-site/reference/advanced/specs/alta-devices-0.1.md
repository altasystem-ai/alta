---
title: "alta.devices/0.1: the devices paired with a server"
type: "reference"
---

# alta.devices/0.1: the devices paired with a server

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-devices-0.1.md"><code>docs/standards/alta-devices-0.1.md</code></a> · <code>npm run docs:gen</code></p>

Status: **alpha**. Code: [`server/devices/store.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/devices/store.mjs), [`server/devices/index.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/devices/index.mjs), [`server/routes/devices.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/devices.mjs). Tests:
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
```

The token is given once. The device keeps it in its system's secure store.

## 4. On the machine

`~/.local/state/alta/devices.json`, mode 600: each device and the SHA-256 of its token, never the token. A file that
cannot be read refuses every device and is never replaced.
