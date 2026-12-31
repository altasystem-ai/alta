# RFC 0098: Paired devices (`alta.devices/0.1`)

| | |
|---|---|
| State | draft |
| Format | new `alta.devices/0.1`; the server's option `--device-origin`; the closed table of executors (`devices.access`); the routes `/api/devices` and the paths `/device/` |
| Issue | none |
| Authors | the maintainers |

## Problem

The server listens on the loopback and knows one token, the page's, which opens every route. A phone cannot reach it,
and giving a phone that token would give it the whole machine, with no way to withdraw one phone alone.

## Proposal

[alta-devices-0.1](../docs/standards/alta-devices-0.1.md): the owner gives the server one https origin, held by a proxy
of their private network (Tailscale Serve), or opens it from the page (the executor `devices.access`, a plan card); the page shows a code once; the device exchanges it for a token of its own.

A device follows a stream of numbered events and takes up where it stopped, for 30 days; past that, or when the server
cannot tell, it is told to read everything again (`reset`) and never left with a silent gap.

A device reads the owner's decisions and answers the reviews of flows. An answer names what was seen: files changed
since, or a part the device could not show, refuse it. Each press carries a key kept by the machine before it acts, so
that a request sent again after a cut never acts twice.

## Rules

None for `alta lint`: nothing here is written by an author.

## Compatibility

Additive. Without `--device-origin` no device can pair and nothing changes.

## Security and privacy

- The server still listens on 127.0.0.1 only.
- On the devices' host only `/device/` answers. The page's token opens nothing there, and a device's token opens
  nothing on the page's host.
- The file keeps a digest of each token. A code is 24 random bytes, works once, and ends after five minutes.
- A withdrawn device is refused from its next request.

## How it is shown

Settings › This Mac lists the devices, withdraws one after a second press, and shows a QR code that says
`alta://pair?origin=<origin>&code=<code>`. The code is on that page only, for its five minutes.

## Alternatives

- The page's token on the phone: no limit, and no way to withdraw one device.
- Listening on every interface: an open port on each network the machine joins.

## Implementation and examples

`server/devices/`, `server/routes/devices.mjs`, `tests/devices.test.ts`.

## Open questions

Videos, and files given at the start of a run, shown on a device, so that a review of them can be answered there.

## Changes during comment
