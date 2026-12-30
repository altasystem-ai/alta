# The clean-install test, in a VM

What a new owner does, played by a script, on a blank Mac: the signed DMG downloaded, the app installed from it, its
setup played (Claude signed in, OpenClaw installed and connected, the agent made), a question to the agent, which has to
answer, then the app used: a session, a voice note, a chart added and removed, a brief, an automation. Everything is
real: the installers, the network, Claude. Nothing runs on your own Mac's setup: the app lives in a throwaway macOS VM (Tart), and Playwright on your Mac drives the app's own page through an SSH tunnel.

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
4. **The test accounts**: `npm run test:accounts`, once, by the developer, at a terminal
   ([below](#the-test-accounts-each-developers-own)).
5. `npm ci` in the repository, and Google Chrome (Playwright drives it, as `npm run e2e` does; `PW_CHANNEL` for another).

## A run

```sh
npm run dist                                           # the signed, notarized DMG (or take a release's DMG)
npm run test:vm -- dist-app/Alta-OS-*-arm64.dmg     # with Claude; --mind local for a model on the machine
```

`scripts/vm-test/run.sh <dmg> [--play setup|world] [--runtime openclaw|hermes] [--mind claude|local] [--vm NAME] [--until agent|settle|wake] [--keep]` does
six things, each also a script of its own. Hermes is announced (Soon) on the first screen: `--runtime hermes` needs a DMG built
from a branch where its choice in `engine/chart.json` has no `soon`.

| Step | Script | What it does |
|---|---|---|
| Room | `room.sh` | Checks that the Mac can hold the VM (memory, disk, fewer than two VMs running), or says what is missing |
| Claude | `claude-test-token.sh` | Asks Claude one question with the test token, and has it made again if it is refused, before any VM is made |
| Prepare | `prepare-vm.sh <vm> <dmg> --sudo-free` | Clones the blank image, logs `admin` in at boot (the app needs a screen session), copies the DMG to Downloads with a browser's quarantine, checks Gatekeeper accepts it |
| Install | `install-app.sh <vm> [--claude]` | Mounts the DMG, copies the app to Applications, opens it, waits for its server. `--claude`: signs the VM's Claude Code in with the test token first |
| Play | `drive-setup.mjs --vm <vm> --mind <mind>` | Opens the app's page from your Mac, answers the setup's questions, presses Install, waits for the agent and asks it a question. Stops at the first failure |
| Use | `play-app.mjs --vm <vm>` | Uses the app, one line per step ([below](#the-app-used-step-by-step)). `--until agent` leaves it out |

Most of a run is downloads (Apple's command line tools, Homebrew, Node, OpenClaw, the models). On a network of about
1 MB/s: the app opens after about 50 minutes, everything installed in a little over 2 hours, then 1 h 30 for the app used.
The log is `~/.alta-vm-test/runs/<vm>/drive-setup.log` (outside `test-results/`, which Playwright empties), with every
change of the install and its time, and a screenshot of each question and of each stop. It ends on a `RESULT:` line:

- `installed, the agent answers`: played to the end. The VM is deleted (keep it with `--keep`).
- Anything else: what the program said is above it. The VM stays: `tart run <vm>` to see its screen,
  `~/.alta-vm-test/ssh <vm>` for a shell, the step's journal in `~/.local/state/alta/jobs` and
  `~/.local/state/alta/steps` there. `nothing moved on the screen` comes after 25 minutes (`--stall <ms>`).

`drive-setup.mjs` takes `--runtime` (the program of the agent, OpenClaw unless told), `--mind`, `--memory`, `--agent` and `--name`; the other choices are the ones proposed. A step that
fails is tried again by the page itself. The tunnel has a port of its own: this Mac's own Alta OS can stay open.
The VM has 16 GB of memory (`prepare-vm.sh … --memory 16384`, which `run.sh` asks for): below that, the setup offers
neither a model nor the memory on the machine. A Mac of 24 GB holds one such VM at a time; one
of 16 GB holds none.

`--play world` plays Alta World's prologue instead, with `drive.mjs`: Skip on the films, Continue, the choice of mind, the
Daemon's name, each step's agreement. Its log is `drive.log`, and ends on `RESULT: played to the end`, `FAILED <step>`,
`BLOCKED <step>` or `STALLED`.

## An OpenClaw update that breaks

`zsh scripts/vm-test/broken-update.sh <vm>`, on a VM kept after a run played to the end (`--keep`): it installs a next
version of OpenClaw whose Gateway stops as soon as it starts, then touches nothing. Alta OS has to restart it, go back
to the version before by itself, and the agent has to answer. About an hour at most; the log is `broken-update.log`,
next to the run's, and ends on a `RESULT:` line.

## Seven breakdowns repaired alone

`zsh scripts/vm-test/breakdowns.sh <vm> [name…]`, on the same kind of VM: each breakdown is caused, then nothing is
touched. The guard reads its proofs every 5 minutes and acts at the second failure, so each takes 10 to 20 minutes;
`download` also takes the time of about 1 GB. After each, the journal must say `fixed`, the program must be there again
and the agent must answer. The log is `breakdowns.log`: a line `PASS` or `FAIL` for each, then `RESULT:`.

| Name | How it is caused | What repairs it |
|---|---|---|
| `settings` | OpenClaw's settings file cut at 200 bytes, its Gateway restarted | `settings-openclaw`: the last good settings, the broken file kept aside |
| `memory` | the memory's server frozen (`kill -STOP`) | `restart-memory` |
| `dropped` | Ollama's service taken out of launchd | `restart-ollama`: the service loaded again |
| `postgres` | Alta's own Postgres taken out of launchd | `need-postgres-own-restart` |
| `disk` | 3 GB of old cache, and the limit put 1 GB above what is free (put back after) | `clean-disk` |
| `download` | the embeddings model removed, then the guard and its download killed in the middle | `need-ollama-pull`, started again |
| `network` | 20 minutes without Internet (the firewall of the VM, which puts it back by itself) | nothing, or `need-<channel>-reconnect` for a channel that gave up: all that was healthy is healthy again within 25 minutes of its return |

`network` tries a channel only when one is connected in the VM (`npm run test:accounts` has the Telegram bot of the tests);
WhatsApp, the one that gives up, needs a phone that scans its code. The log says which channels were there.

## The data removal chart, in an invented world

`data-removal-world.py` plays eight data brokers, the public list, a search engine and a mailbox, for a person who does not
exist: nobody real is searched for or written to. It points real host names at the VM itself, so it runs in a VM only.

```sh
sudo python3 data-removal-world.py up       # in the VM; stays open. REMOVAL_ADDRESS=<ip> when the browser refuses 127.0.0.1
python3 data-removal-world.py check         # what the sites and the mailbox received: PASS or FAIL per rule, then RESULT:
sudo python3 data-removal-world.py down     # puts the VM back
```

The chart `data-broker-opt-out` is set for Quillon Vanderwekken, Springfield, Illinois, United States, `quillon@gmail.com`,
app password `test-only-pass`. Over SSH, macOS refuses to trust the world's certificate for the browser: Chrome takes it from its
managed policy `CACertificates` instead. Removal, then Replies, then both again (one company refuses emails and asks for its form):
`check` ends on `RESULT: played to the end`.

## The app used, step by step

`play-app.mjs` clicks the app's own pages from your Mac, and proves each step by its effect on the VM. No model drives it;
the only one asked is the agent's own, a few short questions.

| Step | What is clicked | What proves it |
|---|---|---|
| `agent` | a new session, a question | the right answer in the session |
| `memory` | the memory read in the VM without the agent (its program, its server, its models), a note put in it and searched; then two new sessions, a fact in one, its question in the other | the note found by the memory's own search, and the fact in the second answer |
| `restart` | nothing: Hermes' gateway stopped by its own command (with `--runtime hermes` only) | it runs again, started by Alta, and the agent answers |
| `transcription` | nothing: a voice note made with `say` | the agent program writes down its words |
| `voice` | Local voice added from Charts | it says a sentence, whose words are written down |
| `resume` | Briefs added from Charts and left halfway, then Resume on its page | its install is done |
| `briefs` | Briefs added from Charts, a brief asked in a session | a new PDF |
| `delivery` | nothing | the same PDF on the reMarkable, or in iCloud Drive |
| `automation` | a new automation, made and run, then removed | its run ended well, and the file it had to write |
| `remarkable` | nothing | a document sent to `/Alta-test`, read back the same, then removed |
| `google` | Google added from Charts, its account put in as soon as the app has installed `gog` | Google answers for the mail and the calendar, both read; nothing of them is written in the log |
| `telegram` | the bot's token typed in System, Channels | the agent program's own probe of the bot |
| `uninstall` | a chart removed from Charts | nothing of it runs or stays in the commands |

It prints one line per step, then `RESULT: 6 passed, 0 failed, 3 not tested (…)`, and writes `result.json` in the run's
folder. **PASS**: played to the end. **FAIL**: its cause and its screenshot; only the steps that need it are left out.
**SKIPPED**: not tested, with what is missing and the command that gives it, or not a step of the program of the agent
(with Hermes: `transcription` and `voice`). Exit 0 without a FAIL.

On the reMarkable, a test writes in the folder `/Alta-test` only, briefs included, and removes what it wrote.

Read the summary only; open a screenshot when a step fails. On a VM kept with `--keep`, one step is played again alone:

```sh
node scripts/vm-test/play-app.mjs --vm <vm> --only automation,uninstall
```

## The test accounts, each developer's own

`npm run test:accounts` asks for each account the real tests use, checks that it answers, and keeps it in the login
keychain of the developer's own Mac. Nothing is shared between developers and nothing is in the repository: the same
command on another Mac connects that developer's accounts. After that, no test asks for them again.

| Account | What is asked, once |
|---|---|
| `claude` | An **Authorize** on claude.ai ([below](#the-claude-account-of-the-tests)) |
| `remarkable` | A one-time code of my.remarkable.com. It makes a pairing of its own: this Mac's pairing stays as it is |
| `telegram` | The token of a bot made for the tests with @BotFather. Never a bot in use: Telegram gives a bot's messages to one machine at a time |
| `google` | A sign-in on Google's page, read only (Gmail, Calendar), with an account for the tests. It needs `gog` (`brew install gogcli`) and is kept apart: this Mac's own Google connection stays as it is |

Enter skips one. Codes and tokens are typed by the developer, never by their coding agent; the agent uses what is there:

- `npm run test:accounts -- --check` says in one line per account whether it answers (`--only claude,remarkable`, `--json`).
  Exit 0: all answer; 1: one is missing or refused; 3: a service could not be asked.
- `npm run test:accounts -- --vm <vm>` signs a test VM in with them. Google comes once the app has installed `gog` there
  (its Google chart does): before that, the command says so; run it again with `--only google` afterwards.
- `npm run test:accounts -- --connect remarkable` connects one again.

A test whose account is missing says which one and gives this command; it never counts what it skipped as tested.

## The Claude account of the tests

A test that needs Claude never stops at a sign-in and never asks the owner for an account: it takes the test token, a
long-lived token of Claude Code (`claude setup-token`, one year) kept in the Mac's keychain (service
`alta-test-claude-token`).

| Need | Command |
|---|---|
| Is Claude ready for the tests? | `zsh scripts/vm-test/claude-test-token.sh --check` |
| Make it ready | `zsh scripts/vm-test/claude-test-token.sh` |
| Claude Code of a VM signed in | `zsh scripts/vm-test/claude-test-token.sh --vm <vm>` |
| Claude Code signed in for a test on this Mac, in a temporary home | `zsh scripts/vm-test/claude-test-token.sh --home <dir>` |

A token in the keychain proves nothing: Claude refuses it when its organization has no active subscription or does not
allow it. So the check asks Claude a real question.

### When the token is refused

`claude-test-token.sh` then makes a new one, once a year at most while the subscription lives: Claude Code opens the
browser on claude.ai, and the script waits 15 minutes.

1. The script names the account signed in to this Mac's Claude Code. Use that one: its subscription is the active one.
2. In a browser already signed in to claude.ai, choose the organization with the subscription, then **Authorize**. The
   owner's coding agent may do this when the owner agreed to it.
3. The script reads the token by itself, checks that Claude answers, and only then replaces the kept one.

A password or a sign-in code is typed by the owner, never by an agent. An agent that meets one leaves the script
waiting, and asks for that one thing, naming the page; it never goes on without Claude or with another model instead.
Exit 3 is not a refusal: Claude could not be reached, or the account is at its limit; a new token would change nothing.

Never copy the Mac's own sign-in (`Claude Code-credentials` in the keychain) into a VM: its refresh token is used by one
machine at a time, and the Mac would be signed out.

## What it does not test

- **The browser sign-in at claude.ai, in the VM.** The run starts from Claude Code already signed in with the test token
  (`~/.claude/.credentials.json` in the VM, mode 600). Everything after (OpenClaw on Claude, the agent answering) is
  real. The sign-in card itself is tested with fakes (`tests/ui/signin.spec.ts`, `tests/e2e/signin.write.spec.ts`).
- **Gatekeeper's first-launch question** ("downloaded from the Internet, open it?"): `spctl` checks the app is accepted,
  then the quarantine is lifted, since that dialog cannot be clicked from SSH.
- **macOS's admin password dialogs**: `--sudo-free` lets `sudo` run without a password in the test VM only. A VM made
  for a person (`prepare-vm.sh` without it) asks as a Mac does.

## A VM for a person

To hand someone a clean Mac to try it by hand: `zsh scripts/vm-test/prepare-vm.sh <vm> <dmg>` (no `--sudo-free`),
then `tart run <vm>`. The DMG is in Downloads, nothing else is installed.
