#!/usr/bin/env bash
# publish-cli.sh: publishes @altasystem/cli to npm, by hand, from the owner's own Terminal.
#
# The first publish of a package is done by hand: npm lets a package name its trusted publisher (release.yml, see
# docs/oss/RELEASE-PROCESS.md) only once the package exists. Later versions go through release.yml.
#
#   bash scripts/publish-cli.sh            check, build, test, show the package, ask, publish
#   bash scripts/publish-cli.sh --dry-run  the same without logging in or publishing (npm publish --dry-run)
#
# Steps: main up to date with origin/main and clean; name @altasystem/cli, not "private", version not on npm yet;
# npm ci; build; the CLI's tests; the package's content; `npm login` only if `npm whoami` fails; a yes; `npm publish
# --access public` (npm asks for the 2FA code itself); `npm view @altasystem/cli version`.
# No secret goes through this script: no token in an argument, a variable or a file. npm handles login and 2FA.
# Provenance needs a CI identity (OIDC): a publish from a laptop is made without it (--provenance=false).
set -euo pipefail

DRY=0
case "${1:-}" in
  "") ;;
  --dry-run) DRY=1 ;;
  -h|--help) sed -n '2,14p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
  *) echo "usage: bash scripts/publish-cli.sh [--dry-run]" >&2; exit 2 ;;
esac

NAME="@altasystem/cli"
# The repository: the one holding this script, else ALTA_REPO, else ~/alta_system/alta (a copy run from elsewhere).
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
[ -f "$ROOT/tools/cli/package.json" ] || ROOT="${ALTA_REPO:-$HOME/alta_system/alta}"
PKG="$ROOT/tools/cli"
say() { printf '\n== %s\n' "$*"; }
die() { printf '\nSTOP %s\n' "$*" >&2; exit 1; }

cd "$ROOT"
[ -f "$PKG/package.json" ] || die "no tools/cli/package.json here ($ROOT): run this script from the alta repository."

say "1. main, up to date and clean"
branch="$(git rev-parse --abbrev-ref HEAD)"
if [ "$branch" != main ] && [ "$DRY" = 1 ]; then
  echo "dry run on branch '$branch' (a real publish runs from main only)"
else
  [ "$branch" = main ] || die "this checkout is on '$branch': switch to main (git switch main), then run again."
  [ -z "$(git status --porcelain)" ] || { git status --short; die "local changes: commit or remove them, then run again."; }
  git fetch --quiet origin main
  git merge --quiet --ff-only origin/main || die "main has commits that origin/main does not have: sort it out, then run again."
  echo "main at $(git rev-parse --short HEAD), same as origin/main"
fi

say "2. name and version"
read_pkg() { node -p "const p=require('$PKG/package.json'); $1"; }
[ "$(read_pkg 'p.name')" = "$NAME" ] || die "tools/cli/package.json is not $NAME."
[ "$(read_pkg 'String(p.private===true)')" = false ] || die "tools/cli/package.json still says \"private\": true: the pull request that opens the CLI is not merged yet."
VERSION="$(read_pkg 'p.version')"
if published="$(npm view "$NAME@$VERSION" version 2>/dev/null)" && [ -n "$published" ]; then
  die "$NAME@$VERSION is already on npm: a new version goes through a changeset and release.yml."
fi
echo "$NAME@$VERSION, not on npm yet"

say "3. dependencies and build"
npm ci --ignore-scripts --no-audit --no-fund
(cd "$PKG" && npm run build)

say "4. the CLI's tests"
npx vitest run tests/cli.test.ts tests/cli-polish.test.ts tests/cli-repos.test.ts tests/cli-runtime.test.ts tests/cli-verify.test.ts tests/packages-publish.test.ts

say "5. what the package holds (npm publish --dry-run: nothing is sent)"
check="$(cd "$PKG" && npm publish --dry-run --ignore-scripts --access public --provenance=false 2>&1)" || { echo "$check"; die "npm publish --dry-run failed."; }
echo "$check"
# npm "auto-corrects" a manifest it finds wrong by dropping fields (a bin entry, for one): never publish that.
if grep -q "auto-corrected" <<<"$check"; then die "npm would change tools/cli/package.json at publish (see above): fix the manifest first."; fi
grep -q "bin/alta.mjs" <<<"$check" || die "the package has no bin/alta.mjs."

if [ "$DRY" = 1 ]; then
  echo
  echo "Dry run done: nothing was published. Without --dry-run, the script logs in to npm if needed, asks, then publishes."
  exit 0
fi

say "6. npm account"
if user="$(npm whoami 2>/dev/null)"; then
  echo "logged in to npm as $user"
else
  echo "not logged in to npm: npm opens its own login (browser or prompts)."
  npm login
  user="$(npm whoami)" || die "still not logged in to npm."
  echo "logged in to npm as $user"
fi

say "7. publish"
printf 'publier %s@%s sur npm, en public, en tant que %s ? (o/N) ' "$NAME" "$VERSION" "$user"
read -r answer
case "$answer" in o|O|oui|Oui|OUI|y|Y|yes) ;; *) echo "Not published."; exit 0 ;; esac
# The package was just built and tested: --ignore-scripts keeps prepack from rebuilding it. npm asks for the 2FA code.
(cd "$PKG" && npm publish --ignore-scripts --access public --provenance=false)

say "8. on npm"
for i in 1 2 3 4 5 6; do
  v="$(npm view "$NAME" version 2>/dev/null || true)"
  [ "$v" = "$VERSION" ] && { echo "$NAME@$v is on npm."; exit 0; }
  sleep 5
done
echo "npm does not show $NAME@$VERSION yet (it can take a minute): npm view $NAME version"
