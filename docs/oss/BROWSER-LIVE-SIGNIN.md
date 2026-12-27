# Signing in to a site in a hosted world: the live view of the agent's browser

Status: **design note, not built.** Nothing in `cloud/`, `server/` or `client/` implements it yet. It is the sign-in
step of the provider `vm-chromium` of a browser need (`docs/standards/alta-chart-extensions-0.2.md` §4a, "A browser and its
sites"): one step per site, "Sign in to mail.google.com in your agent's browser, shown live in a game window".

## What the owner sees

1. The install quest of a chart with `"needs": { "browser": { "sites": ["mail.google.com"] } }` reaches the step of
   that site. The step has a button "Open the browser".
2. A game window opens: a live picture of the VM's Chromium, already on `https://mail.google.com`, with the address
   bar drawn by the game (read only: the host, and a lock when the page is HTTPS with a valid certificate).
3. The owner clicks and types into it as into any page: their password and their second factor go to the real
   site. They close the window and say it is done (the step's proof is the owner's word, §4a).

## Choice: the Chrome DevTools Protocol, not VNC

| | CDP screencast (chosen) | noVNC |
|---|---|---|
| What runs on the VM | Chromium only (`--headless=new`), its DevTools on a pipe | an X server (Xvfb), a window manager, a VNC server, websockify, Chromium headful |
| What is shown | the page only, one tab | a whole desktop: other windows, dialogs, the browser's own menus |
| Input | `Input.dispatchMouseEvent`, `Input.dispatchKeyEvent`, `Input.insertText` | raw VNC events |
| Scope | the server opens one tab, on the site of the step, and can refuse to leave its host | anything the desktop allows |
| Weight | a few frames per second of JPEG, only while the window is open | a constant stream, more packages in the image |

CDP keeps the attack surface to one tab of one browser, needs no extra package in the image, and lets the server
enforce "this window shows the site of this step" (see below). Its cost: the game draws the address bar and the
cursor, and some sites detect headless Chromium (a `--headless=new` Chromium with a normal user agent passes most;
a site that refuses it is a limit to say on the step, not to work around).

## How it flows

```
owner's browser ── wss://w-<id>.<players' domain>/api/browser/live ──> gateway ── pinned HTTPS ──> VM: game server
                                                                                                   │ CDP over a pipe
                                                                                                   v
                                                                                        Chromium (agent profile)
```

- **The game server** (`server/`, on the VM) owns the session: route `GET /api/browser/live?step=<quest uid>.<step id>`
  upgraded to a WebSocket. Auth is the hosted mode's: `X-Alta-Auth` signed by the gateway, exact `Host` and
  `Origin` (`docs/standards/hosted-mode.md`). It needs the capability `setup` (it is a sign-in), and the step must be
  a site step of an installed or installing chart whose browser need is bound to `vm-chromium`: the site comes from
  the chart, never from the request.
- **Chromium** is started by the server with a constant argv (an executor of the closed list, say `browser.live`,
  cap `setup`, hosted only, `card: plan`): `--headless=new --remote-debugging-pipe --user-data-dir=<the agent's
  profile> --no-first-run --no-default-browser-check`, no remote debugging port (a port would be reachable by any
  process of the VM). The profile is the agent's own, the same one its `browser` tool uses later.
- **Frames**: `Page.startScreencast { format: "jpeg", quality: 70, maxWidth, maxHeight, everyNthFrame }`; each
  `Page.screencastFrame` is acknowledged and sent as one binary WebSocket message, never written anywhere. The
  window's size sets `Emulation.setDeviceMetricsOverride`.
- **Input**: the page sends `{ t: "mouse", type, x, y, button, clicks }`, `{ t: "key", type, key, code, text,
  modifiers }`, `{ t: "text", text }` (paste) and `{ t: "wheel", dx, dy }`; the server checks the shape and the
  bounds, then calls `Input.dispatch*`. A key event's text is never logged, counted or kept: the handler holds no
  buffer, and the server's request log records the route and the duration only.
- **Navigation lock**: the server listens to `Page.frameNavigated` and `Target.targetCreated`. A main-frame
  navigation outside the step's site and the hosts a sign-in of that site goes through (an allow list per site in
  the provider table, such as `accounts.google.com` for `mail.google.com`; absent, the site and its subdomains) is
  shown but marked "left the site", and a new tab or window is closed and its URL opened in the same tab only if it
  is allowed. The owner can always go back to the site.
- **End**: the owner closes the window, or "Done" on the step. The server stops the screencast, closes the tab
  (`Target.closeTarget`), keeps the profile (that is the point: the session cookie stays in it), and closes
  Chromium if the agent is not using it.

## Rules

- **No recording.** Frames and input go from socket to pipe and back; nothing is written to disk, to the run
  journal, to the save, to telemetry or to the control plane. No screenshot is taken for a test or a support
  ticket. The page shows "Not recorded" in the window's title bar.
- **Timeouts.** A session lasts 15 minutes at most and closes after 2 minutes with no input; one session per world
  at a time (a second one closes the first, which is told why). The free tier's end closes it like the rest of the
  world.
- **Secrets.** The password goes from the owner's keyboard to the site's page inside Chromium; the game server only
  relays key events. It never reads a field's value, never calls `Runtime.evaluate` on the page, never reads a
  cookie. The later proof (§4a) reads only whether the profile's cookie store has a row for the host
  (`Network.getCookies` returns values, so it is **not** used; the store is read with SQLite, read only, host column
  only, while Chromium is closed, or not at all).
- **Same rule as typed secrets** (AGENTS.md §2): not in a URL, not in a log, not echoed back, not sent to Alta's
  control plane or Supabase.

## What is not settled (owner)

1. **The gateway sees the stream in clear.** `cloud/README.md` says TLS for `*.<players' domain>` ends at Fly's edge
   and the gateway re-encrypts to the VM (`cloud/gateway/gateway.ts`). So the key events of a password pass,
   decrypted, through Alta's gateway process memory (never logged, but readable by whoever runs it). The same holds
   today for the game's password fields. To truly have "nothing passes through Alta", the gateway must pass TLS
   through to the VM (SNI routing, the VM holding a certificate for its own `w-<id>` host), or the page must
   encrypt the input end to end to a key of the VM. Decide before building this.
2. **Chromium in the image.** `cloud/image/Dockerfile` installs `chromium-browser` from Ubuntu 24.04, which is a
   transitional package that installs the snap: snaps do not run in that container. Use Google's Chrome for Testing
   or Debian's `chromium` instead, pinned and checked by digest.
3. **Egress of a free world.** A free world's network is bridled (`cloud/README.md`: "no network bridle" is a paid
   feature). The sites of a browser need must be reachable: allow the hosts of the installed charts' browser needs,
   or say on the consent step that a free world cannot sign in.
4. **Bot checks.** Some sign-ins show a CAPTCHA or refuse a datacenter address. The owner solves a CAPTCHA
   themselves in the window; a site that refuses the VM's address is a limit to say, never to work around.

## Tests to write with it

A fake Chromium under `tests/fakes/` that speaks CDP on a pipe (frames from a fixed image, input echoed to a log the
test reads); route tests for auth, capability, a step that is not a site step, a site from the request (refused),
the navigation lock, the timeouts, and that no input text appears in any log or file of the temporary home; a
Playwright test of the window in the demo state with the fake.
