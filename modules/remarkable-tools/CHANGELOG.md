# Changelog

All notable changes to this package. Versions follow semver; releases are git tags `v<version>`.

## 0.2.12 - 2026-12-27
- `rm-redraw.py --put`: a document of the same name is copied to the backups before it is replaced, with what was written
  on it; when it cannot be copied, nothing is uploaded.
- `rm-pull-annotations.py`, `rm-append-lines.py`: the downloaded notebook no longer stays in the temporary files.

## 0.2.11 - 2026-12-27
- The Homebrew formula reads this repository, and installs the Hershey letters. The GitLab CI file is gone: the
  repository's own CI runs the selftest.

## 0.2.10 - 2026-12-27
- The Hershey letters (`hershey.json`) come with the package: `rm-append-lines.py` and `rm-new-notebook.py` read them next
  to themselves, no longer from a file of `~/.local/share/rm-append` that nothing installed.

## 0.2.9 - 2026-12-26
- The chart is written in the short format (`alta.chart/0.2`). The tools are the same.

## 0.2.8 - 2026-12-26
- The chart says what changed, in English and French. The tools are the same.

## 0.2.7 - 2026-12-25
- `rm-pull-annotations.py`: handwriting is laid on the printed page it was made on, also when pages were added or deleted
  on the tablet; a notebook with a blank page is read.
- `rm-new-notebook.py --replace` refuses a page that holds typed text or a highlight, as it does for handwriting.
- `rm-watch.py` says the path a renamed or moved document has now, and fails (exit 1) when the cloud does not answer.
- `rm-write-queue.py`: a night when a line is deferred is not one of its three tries.

## 0.2.6 - 2026-12-25
- Documentation only: where to clone, macOS only, the path of the Python venv.

## 0.2.5 - 2026-12-22
- A page written on the tablet between the download and the upload stops the upload, whichever page it is: the upload
  replaces the whole document (`rm-append-lines.py`, `rm-new-notebook.py --replace`).
- `rm-write-queue.py`: a night without network no longer drops the queued lines, and lines uploaded but not verified
  are never written a second time.
- `rm-watch.py` remembers a change once it said it.

## 0.2.2 - 2026-11-30
- Fix (regression of 0.2.1): rmapi is looked up in the config's `rmapi` key, then on PATH, then in the XDG user bin
  dir (`$XDG_BIN_HOME`, default `~/.local/bin`, where rmapi's install puts it). 0.2.1 dropped the last step, so
  an rmapi there was not found under launchd/cron or any PATH without that dir.

## 0.2.1 - 2026-11-30
- rmapi is found through the config's optional `rmapi` key, else on PATH; no script assumes a fixed user bin
  directory any more. Set `rmapi` in the config when running from launchd or cron.
- `rm-new-notebook.py` and `rm-write-queue.py` load `rm-append-lines.py` from their own folder (the clone), not from
  the link directory.
- `scripts/check.sh`: a command that is not installed, or installed from another checkout, is a WARN with the setup
  command (was FAIL); a dangling link or a regular file in the way stays a FAIL.
- Selftest: no fixed user bin dir, `check.sh` on a fresh HOME, `install.sh` + `check.sh`, dangling link.
- Packaging and docs: Homebrew formula (`Formula/remarkable.rb`, HEAD), GitLab CI (lint + selftest), README
  sections (install, configuration, usage, tests, limits, third-party terms), CONTRIBUTING, this changelog.

## 0.2.0 - 2026-11-28
- Standalone. Config moved from a shared assistant config file to `~/.config/remarkable/config.json` (same keys, plus
  `data_dir`); `ALTA_RMC_PYTHON` renamed `RM_RMC_PYTHON`; backups and redraws under the data dir; `rm-redraw.py`
  default folder = the config's `default` alias; `rm-write-queue.py` reports to `--report-dir`/`RM_REPORT_DIR` only,
  in local time; the assistant skills moved out of the package.
- Licence: Apache-2.0 (`LICENSE`, `NOTICE`).

## 0.1.0 - 2026-11-28
- First release, extracted as a standalone repo.
