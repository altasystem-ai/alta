# The clean-install test, in a VM

What a new player does, played by a script, on a blank Mac: the signed DMG downloaded, the app installed from it, then
the whole prologue played in the app (the base, the machine, the mind, Claude signed in, OpenClaw connected, the Daemon
named, its home built). Everything is real: the installers, the network, Claude. Nothing runs on your own Mac's setup:
the app lives in a throwaway macOS VM (Tart), and Playwright on your Mac drives the app's own page through an SSH tunnel.

Run it before a release, and after any change to the install path, the onboarding or the runs engine. The unit and
Playwright tests use fakes; this one is the only test that meets the real programs.

## Once per Mac

1. **Tart** (Apple Silicon only): `brew install cirruslabs/cli/tart`.
2. **The blank image** `alta-blank27`: a macOS VM with nothing installed but an account `admin` / `admin` and Remote
   Login (SSH) on. Make it from Cirrus Labs' vanilla image:
   ```sh
   tart clone ghcr.io/cirruslabs/macos-tahoe-vanilla:latest alta-blank27
   tart set alta-blank27 --disk-size 120   # the downloads need room
   ```
   (its account is already `admin` / `admin` with SSH on). Keep it stopped: every run clones it.
3. **The SSH helper** `~/.alta-vm-test/ssh` (opens `ssh admin@<vm ip>` with the test password, no key to set up):
   ```sh
   mkdir -p ~/.alta-vm-test
   printf '#!/bin/sh\necho admin\n' > ~/.alta-vm-test/askpass
   cat > ~/.alta-vm-test/ssh <<'X'
   #!/bin/sh
   vm=$1; shift
   SSH_ASKPASS="$HOME/.alta-vm-test/askpass" SSH_ASKPASS_REQUIRE=force exec ssh -o PubkeyAuthentication=no \
     -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o LogLevel=ERROR -o ConnectTimeout=10 \
     -o ServerAliveInterval=15 "admin@$(tart ip "$vm")" "$@"
   X
   chmod 700 ~/.alta-vm-test/ssh ~/.alta-vm-test/askpass
   ```
4. **Your Claude test token** (for the Claude way; skip it to test with a model on the machine only):
   ```sh
   zsh scripts/vm-test/claude-test-token.sh
   ```
   It runs `claude setup-token`: your browser opens, you sign in to Claude with your own account and authorize. The
   script reads the token from the terminal by itself (nothing to copy or paste), checks that Claude answers with it,
   and saves it in your Mac's keychain (service `alta-test-claude-token`). It never goes in a file, the repository or
   the chat. Each person uses their own account: run it once on your Mac. The token lasts a year; run the script again
   when Claude says it expired.
5. `npm ci` in the repository, and Google Chrome (Playwright drives it, as `npm run e2e` does; `PW_CHANNEL` for another).

## A run

```sh
npm run dist                                           # the signed, notarized DMG (or take a release's DMG)
npm run test:vm -- dist-app/Alta-OS-*-arm64.dmg     # Claude way; --mind local for a model on the machine
```

`scripts/vm-test/run.sh <dmg> [--mind claude|local] [--vm NAME] [--until settle|wake] [--keep]` does three things, each
also a script of its own:

| Step | Script | What it does |
|---|---|---|
| Prepare | `prepare-vm.sh <vm> <dmg> --sudo-free` | Clones the blank image, logs `admin` in at boot (the app needs a screen session), copies the DMG to Downloads with a browser's quarantine, checks Gatekeeper accepts it |
| Install | `install-app.sh <vm> [--claude]` | Mounts the DMG, copies the app to Applications, opens it, waits for its server. `--claude`: gives the VM's Claude Code your test token first (below) |
| Play | `drive.mjs --vm <vm> --mind <mind>` | Opens the app's page from your Mac and clicks what a person clicks: Skip on the films, Continue, the choice of mind, the Daemon's name, each step's agreement. Stops at the first failure |

A run takes 30 to 60 minutes, most of it the downloads (Xcode command line tools, Homebrew, Node, OpenClaw, the model).
It ends on one of these, in `~/.alta-vm-test/runs/<vm>/drive.log` (outside `test-results/`, which Playwright empties):

- `RESULT: played to the end`: the guide is over, every step proven. The VM is deleted (keep it with `--keep`).
- `FAILED <step>` or `BLOCKED <step>`: the step's own words follow in the log, with a screenshot (`NNN-failed-<step>.png`).
  The VM stays: `tart run <vm>` to see its screen, `~/.alta-vm-test/ssh <vm>` for a shell, the step's journal in
  `~/.local/state/alta/jobs` and `~/.local/state/alta/steps` there.
- `STALLED`: nothing on screen moved for 25 minutes (`--stall <ms>` to change it), with a screenshot.

The log has one line per thing seen (`now: <quest> · <step> · <what the guide says>`) and per click, so it reads as the
path a person took.

## Alta OS: its setup

`drive.mjs` plays the game's prologue. For Alta OS, `drive-setup.mjs` plays its own **setup** instead (same VM from
`prepare-vm.sh` and `install-app.sh`):

```sh
node scripts/vm-test/drive-setup.mjs --vm <vm> --mind local --name Ada
```

It answers the questions (`--mind`, `--memory`, `--agent`, `--name`; the other choices are the ones proposed), presses
Install, then logs every change of the install with its time (`drive-setup.log`) and keeps a screenshot of each question
and of each stop. A step that fails is tried again by the page itself; the run ends when the agent is ready, or when the
page waits for a person, with what the program said. The tunnel has a port of its own: this Mac's own Alta OS can stay
open.

`--mind local` needs a VM with 16 GB of memory (`prepare-vm.sh … --memory 16384`): below that, the setup offers Claude and
ChatGPT only. `--mind claude` stops at the sign-in unless `install-app.sh --claude` stored the test token first, as
Claude Code's own credentials (`~/.claude/.credentials.json`, `claudeAiOauth`): OpenClaw clears `CLAUDE_CODE_OAUTH_TOKEN`
before it asks `claude auth status`, so a token in the environment alone is not enough. The token must belong to an
organization that allows it: a refused one stops at "This account is refused".

## What it does not test

- **The browser sign-in at claude.ai.** A person signs in there; a script cannot, and should not, with anyone's
  account. The Claude way starts from Claude Code already signed in with your test token
  (the token in `~/.claude/.credentials.json` in the VM, mode 600, and `hasCompletedOnboarding` in `~/.claude.json`, as
  Claude Code's first run writes it). Everything after (OpenClaw on Claude, the Daemon answering) is real.
  The sign-in card itself is tested with fakes (`tests/ui/signin.spec.ts`, `tests/e2e/signin.write.spec.ts`).
- **Gatekeeper's first-launch question** ("downloaded from the Internet, open it?"): `spctl` checks the app is accepted,
  then the quarantine is lifted, since that dialog cannot be clicked from SSH.
- **macOS's admin password dialogs**: `--sudo-free` lets `sudo` run without a password in the test VM only. A VM made
  for a person (`prepare-vm.sh` without it) asks as a Mac does.

## A VM for a person

To hand someone a clean Mac to try it by hand: `zsh scripts/vm-test/prepare-vm.sh <vm> <dmg>` (no `--sudo-free`),
then `tart run <vm>`. The DMG is in Downloads, nothing else is installed.
