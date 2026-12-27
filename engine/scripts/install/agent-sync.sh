#!/bin/zsh
# agent-sync.sh: install a personal agent repo's definition files into its OpenClaw workspace (module agent-repos).
# Custom agents with a repo of their own only (personal content, R-059). Core agents are rendered into their workspace
# by alta-bootstrap step 1 (Engine template + <core>/agents/<id>/ fillers, plan 2026-11-28 core-agent overlays and hooks).
# The repo ~/alta_system/agents/<owner>-<domain>/ is an Agent Chart (chart.json, kind agent, one agent; lib/alta_agent_repo.py)
# and the source of truth for the definition (agents/<id>/SOUL.md, IDENTITY.md, AGENTS.md: the chart's files; skills/<name>/,
# scripts/<file>); the workspace keeps its instance files (MEMORY.md, memory/...).
# Copies, not symlinks: OpenClaw only reads bootstrap files and skills whose realpath stays inside the workspace
# (skills.md "Path containment"; bootstrap reads use follow-parents-within-root), so a link into the repo is skipped.
# Per item: identical -> OK; missing or a symlink (old layout) -> copy from the repo; differs -> REFUSE (exit 1), unless
#   --adopt  copy the workspace version INTO the repo (review + commit it there; the privacy hook runs on commit), or
#   --force  archive the workspace copy to ~/.local/share/archive/<date>/agent-sync/<id>-<time>/ and install the repo version.
# Also sets core.hooksPath=hooks in the repo and refuses to run without the privacy hook.
# usage: agent-sync.sh <agent-id | owner-domain | repo-dir> [--dry-run] [--adopt | --force]
#        agent-sync.sh --init <owner>-<domain> --id <agent-id> [--display <name>]   (scaffold a new empty repo)
set -uo pipefail
case "${1:-}" in --help|-h|"") sed -n 2,14p "$0" | sed 's/^# \{0,1\}//'; exit 0 ;; esac
AGENTS_ROOT="${ALTA_AGENTS_ROOT:-$HOME/alta_system/agents}"
REPO_PY="${0:A:h:h:h}/lib/alta_agent_repo.py"   # the repo's chart, read as JSON (Python 3.9, standard library)
GUARD="$HOME/.local/bin/agent-precommit.sh"

write_hook() {  # $1 = repo dir
  mkdir -p "$1/hooks"
  cat > "$1/hooks/pre-commit" <<'EOF'
#!/bin/zsh
# Shared privacy guard (OS module agent-repos). Fails closed when the shared guard is missing.
g="$HOME/.local/bin/agent-precommit.sh"
[[ -x "$g" ]] || { echo "pre-commit: BLOCKED $g missing (privacy guard fails closed)" >&2; exit 1; }
exec "$g" "$@"
EOF
  chmod +x "$1/hooks/pre-commit"
  write_prepush "$1"
}
write_prepush() {  # $1 = repo dir; R-019 push guard (every personal repo: owner group only, never a shared group: alta-system, altasystem-ai)
  cat > "$1/hooks/pre-push" <<'EOF'
#!/bin/zsh
# Shared push guard (OS module agent-repos, R-019). Fails closed when the shared guard is missing.
g="$HOME/.local/bin/agent-precommit.sh"
[[ -x "$g" ]] || { echo "pre-push: BLOCKED $g missing (push guard fails closed)" >&2; exit 1; }
exec "$g" --pre-push "$@"
EOF
  chmod +x "$1/hooks/pre-push"
}

if [[ "$1" == "--init" ]]; then
  name="${2:?--init needs <owner>-<domain>}"; shift 2; id=""; display=""
  while (( $# )); do case "$1" in --id) id="$2"; shift 2 ;; --display) display="$2"; shift 2 ;; *) echo "unknown arg $1" >&2; exit 2 ;; esac; done
  [[ -n "$id" ]] || { echo "--init needs --id <agent-id>" >&2; exit 2; }
  [[ "$name" =~ '^[a-z0-9]+-[a-z0-9-]+$' ]] || { echo "repo name must be <owner>-<domain>, kebab-case (R-018)" >&2; exit 2; }
  d="$AGENTS_ROOT/$name"; [[ -e "$d" ]] && { echo "exists: $d" >&2; exit 1; }
  mkdir -p "$d" && git -C "$d" init -q -b main || exit 1
  write_hook "$d"; git -C "$d" config core.hooksPath hooks
  /usr/bin/env python3 -I "$REPO_PY" scaffold "$d" "$id" "${display:-$id}" || { echo "FAIL cannot write $d/chart.json" >&2; exit 1; }
  cat > "$d/.gitignore" <<'EOF'
# Instance data never enters this repo (plan §0). Defensive; the pre-commit privacy guard fails closed as well.
memory/
journal/
records/
transcripts/
media/
out/
MEMORY.md
USER.md
*.pdf
.DS_Store
EOF
  rt=$(/usr/bin/python3 -I "${0:A:h:h:h}/lib/alta_runtime.py" home --tilde) || exit 2   # the runtime's home (alta_runtime.py)
  print -- "# Instance files (never in this repo)\n\nLive instance: \`$rt/workspace-$id/\`. Definition files are copied from here by \`agent-sync.sh $id\`." > "$d/INSTANCE.md"
  echo "INIT $d (chart.json and a first agents/$id/SOUL.md IDENTITY.md AGENTS.md to write; then alta lint $d, agent-sync.sh $id --dry-run)"
  exit 0
fi

target="$1"; shift; DRY=0; ADOPT=0; FORCE=0
for a in "$@"; do case "$a" in --dry-run) DRY=1 ;; --adopt) ADOPT=1 ;; --force) FORCE=1 ;; *) echo "unknown arg $a" >&2; exit 2 ;; esac; done
(( ADOPT && FORCE )) && { echo "--adopt and --force are exclusive" >&2; exit 2; }
repo=$(/usr/bin/env python3 -I "$REPO_PY" find "$AGENTS_ROOT" "$target" 2>/dev/null)
[[ -n "$repo" ]] || { echo "FAIL no agent repo for '$target' under $AGENTS_ROOT (a folder with chart.json)" >&2; exit 1; }

meta=$(/usr/bin/env python3 -I "$REPO_PY" meta "$repo" 2>/dev/null) \
  || { echo "FAIL $repo/chart.json: not a chart of kind agent with one agent ($(/usr/bin/env python3 -I "$REPO_PY" meta "$repo" 2>&1 >/dev/null))" >&2; exit 1; }
lines=("${(@f)meta}"); id="${lines[1]}"; ws="${lines[4]}"; nf="${lines[5]}"; files=("${(@)lines[6,$((5 + nf))]}")
[[ -d "$ws" ]] || { echo "FAIL workspace missing: $ws" >&2; exit 1; }
[[ -x "$repo/hooks/pre-commit" ]] || { echo "FAIL $repo/hooks/pre-commit missing: no install without the privacy guard" >&2; exit 1; }
if [[ ! -x "$repo/hooks/pre-push" ]]; then (( DRY )) && echo "DRY would add hooks/pre-push (R-019 push guard) in $repo" || { write_prepush "$repo"; echo "INSTALLED hooks/pre-push (R-019 push guard)"; }; fi
[[ -x "$GUARD" ]] || { echo "FAIL $GUARD missing" >&2; exit 1; }
if [[ "$(git -C "$repo" config core.hooksPath)" != "hooks" ]]; then
  (( DRY )) && echo "DRY would set core.hooksPath=hooks in $repo" || git -C "$repo" config core.hooksPath hooks
fi

items=()   # "<path in the repo><TAB><path in the workspace>"
for f in $files; do [[ -e "$repo/${f%%$'\t'*}" ]] && items+=("$f"); done
for d in "$repo"/skills/*(N/) "$repo"/scripts/*(N); do items+=("${d#$repo/}"$'\t'"${d#$repo/}"); done
ARCH="$HOME/.local/share/archive/$(date +%F)/agent-sync/$id-$(date +%H%M%S)"   # the time: a second --force of the day keeps the first's copies
install_item() {  # $1 src, $2 dst
  rm -rf -- "$2" 2>/dev/null; mkdir -p "${2:h}" && cp -Rp "$1" "$2"
}
rc=0
for item in $items; do
  rel="${item#*$'\t'}"; src="$repo/${item%%$'\t'*}"; dst="$ws/$rel"
  if [[ -L "$dst" ]]; then
    # old symlink layout: replace the link (not its target) with a real copy
    if (( DRY )); then echo "DRY    $rel is a symlink: would replace it with a copy"; continue; fi
    rm -- "$dst" && install_item "$src" "$dst" && echo "COPIED $rel (replaced symlink)" || { echo "FAIL   $rel"; rc=1; }
    continue
  fi
  if [[ ! -e "$dst" ]]; then
    if (( DRY )); then echo "DRY    $rel would be copied"; continue; fi
    install_item "$src" "$dst" && echo "COPIED $rel" || { echo "FAIL   $rel"; rc=1; }
    continue
  fi
  if diff -rq "$src" "$dst" >/dev/null 2>&1; then echo "OK     $rel"; continue; fi
  if (( ADOPT )); then
    if (( DRY )); then echo "DRY    $rel differs: would adopt the workspace version into the repo"; continue; fi
    rm -rf -- "$src" && cp -Rp "$dst" "$src" && echo "ADOPTED $rel into $repo (review and commit there)" || { echo "FAIL   $rel"; rc=1; }
  elif (( FORCE )); then
    if (( DRY )); then echo "DRY    $rel differs: would archive the workspace copy and install the repo version"; continue; fi
    mkdir -p "${ARCH}/${rel:h}" && cp -Rp "$dst" "$ARCH/$rel" && install_item "$src" "$dst" \
      && echo "INSTALLED $rel (previous workspace copy archived to $ARCH)" || { echo "FAIL   $rel"; rc=1; }
  else
    echo "REFUSE $rel: workspace copy differs from the repo (rerun with --adopt to take the workspace version, --force to overwrite it)"; rc=1
  fi
done
exit $rc
