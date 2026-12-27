# RFC 0088: The settings of a Mac that restarts alone (`mac.open-pane`, `mac.updates`)

| | |
|---|---|
| State | accepted |
| Format | the closed table of executors (`mac.open-pane`, its `pane` values; `mac.updates`), [runs-routes-checks](../docs/standards/runs-routes-checks.md) |
| Issue | none |
| Authors | the maintainers |

## Problem

A Mac whose agents work all day stays off after a power cut, or waits at the password of its disk. Four settings of
macOS change that: start after a power failure, FileVault off, automatic login, and the app opened at login. macOS
lets no app change the first three without the administrator's password, so a page or a step can only open the right
place of System Settings. `mac.open-pane` opens six panes, none of these.

An update restarts a Mac too: macOS can install a new version by itself, at an hour nobody chose. The two values that
decide it are kept for an administrator, and no executor changes them.

## Proposal

### 1. Four panes

Four values of `pane`, each one constant address in `server/exec/mac-open.mjs`:

| `pane` | System Settings |
|---|---|
| `filevault` | Privacy & Security › FileVault |
| `users` | Users & Groups (automatic login) |
| `energy` | Energy (start up after a power failure) |
| `login-items` | General › Login Items & Extensions |

### 2. The executor `mac.updates { versions }`

`held`: a new version of macOS waits for a person. `auto`: macOS downloads and installs it by itself. Either way, macOS
goes on looking for updates and installs its security fixes and system files by itself. Capability `setup`, macOS, a
plan card, never hosted. One constant command, `defaults write` of five values, run by `osascript` `with administrator
privileges`; the run ends well only when the values read again are the ones asked. Undo: none, the other value puts
it back.

A Mac where nobody chose writes no value: the state is then `unknown`, and the page says so.

## What does not change

The lists stay closed. `mac.open-pane` changes nothing on the machine and has no plan card. No check type is added: the
state of the four settings is read by the app's own route `GET /api/restart`, and no chart asks for them. A file
written before stays valid.

## Security and privacy

Turning FileVault off lets anyone who holds the Mac read its disk. A step that opens `filevault` for that reason says
so in its text. The password is asked by System Settings itself and never passes through the engine. The same
holds for `mac.updates`: the password goes from the person to macOS's own window. While versions are held, someone has to
install them: the card says it.

## Alternatives

- **Changing the settings with the administrator's password** (`pmset`, `fdesetup disable`, `/etc/kcpassword`): not
  chosen. The last one means handling the password of the Mac, and the choice is the owner's.
- **Keeping FileVault on**: `fdesetup authrestart` covers a restart that was planned, not a power cut.

## Implementation and examples

`core/runs/executors.ts` (`PANES`), `server/runs/registry.mjs`, `server/exec/mac-open.mjs`,
`server/exec/mac-updates.mjs`; `tests/exec-mac.test.ts`,
`tests/restart.test.ts`.
