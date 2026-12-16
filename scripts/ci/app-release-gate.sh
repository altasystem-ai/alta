#!/usr/bin/env bash
# scripts/ci/app-release-gate.sh: what a release of the Mac app waits for.
#
# usage: scripts/ci/app-release-gate.sh <version>      (on the machine that builds the release, at the commit released)
#
# Runs scripts/ci/live-openclaw.sh (the conformance charts and the app's channel connections on a real OpenClaw, in a
# throwaway home) and keeps what it printed in dist-app/Alta-OS-<version>.live.txt, the proof joined to the release
# draft (docs/oss/RELEASE-PROCESS.md). It ends badly, and writes no proof, when the version is not the checkout's or
# when the live run fails: no proof, no release.

set -euo pipefail
VERSION="${1:-}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
case "$VERSION" in [0-9]*.[0-9]*.[0-9]*) ;; *) echo "app-release-gate: a version number, like 0.2.21" >&2; exit 2 ;; esac
HAS="$(node -p "require('$ROOT/package.json').version")"
[ "$HAS" = "$VERSION" ] || { echo "app-release-gate: this checkout is version $HAS, not $VERSION" >&2; exit 2; }

mkdir -p "$ROOT/dist-app"
PROOF="$ROOT/dist-app/Alta-OS-$VERSION.live.txt"
LOG="$(mktemp)"
rm -f "$PROOF"
set +e
bash "$ROOT/scripts/ci/live-openclaw.sh" 2>&1 | tee "$LOG"
code=${PIPESTATUS[0]}
set -e
if [ "$code" -ne 0 ]; then rm -f "$LOG"; echo "app-release-gate: the live run failed (exit $code): no release of $VERSION" >&2; exit 1; fi
{
  echo "Alta OS $VERSION, commit $(git -C "$ROOT" rev-parse HEAD), $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "scripts/ci/live-openclaw.sh passed on this machine. What it printed:"
  echo
  sed -e 's/\x1b\[[0-9;]*m//g' "$LOG"
} >"$PROOF"
rm -f "$LOG"
echo "app-release-gate: passed; the proof is $PROOF"
