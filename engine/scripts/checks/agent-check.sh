#!/bin/zsh
# agent-check.sh: read-only check of personal agent repos (module agent-repos).
# Per repo ~/alta_system/agents/<owner>-<domain>/: chart.json is an Agent Chart of kind agent with one agent (author =
# owner, the agent's id and domain; lib/alta_agent_repo.py); naming follows R-018 (dir = owner-domain, id = domain, else
# WARN); local git repo; every repo (R-019): a remote = OK when the R-019 push guard accepts it (<group>/<domain>,
# system.toml group, default <owner>-os, or legacy <owner>-system/<dir>, on an allowed git host, alta-git-host, R-035),
# under a shared group (alta-system, altasystem-ai) or elsewhere = FAIL, hooks/pre-push missing = FAIL; the repo holds
# personal content (its own repo, R-059; chart privacy absent or "personal"): hosted visibility != private = FAIL
# (INFO when offline or no gh/glab); a chart saying "privacy": "shareable" may be public (OK, says so);
# uncommitted changes = WARN; hooks/pre-commit wired (core.hooksPath=hooks) and delegating to agent-precommit.sh
# (a local-only hook = WARN); no instance pattern or private content tracked (agent-precommit.sh --scan-tree);
# agent present in openclaw.json with the same workspace; every definition item is installed in the workspace as a
# real copy (a symlink = FAIL: OpenClaw skips files resolving outside the workspace) identical to the repo (drift = WARN).
# Never writes, fetches or sends. Exit 0 = OK (WARN allowed), 1 = FAIL.
# usage: agent-check.sh [<agent-id | owner-domain>] [--quiet]     (no name = every repo)
set -uo pipefail
unset GIT_DIR GIT_INDEX_FILE GIT_WORK_TREE GIT_PREFIX GIT_OBJECT_DIRECTORY GIT_ALTERNATE_OBJECT_DIRECTORIES GIT_COMMON_DIR  # may be inherited from a calling git hook
case "${1:-}" in --help|-h) sed -n 2,15p "$0" | sed 's/^# \{0,1\}//'; exit 0 ;; esac
QUIET=0; want=""
for a in "$@"; do [[ "$a" == "--quiet" ]] && QUIET=1 || want="$a"; done
AGENTS_ROOT="${ALTA_AGENTS_ROOT:-$HOME/alta_system/agents}"
_rt=$(/usr/bin/python3 -I "${0:A:h:h:h}/lib/alta_runtime.py" shell) || exit 2; eval "$_rt"   # RUNTIME_HOME, RUNTIME_BIN (engine/lib/alta_runtime.py)
CFG="${OPENCLAW_CONFIG:-$RUNTIME_HOME/openclaw.json}"
GUARD="$HOME/.local/bin/agent-precommit.sh"
REPO_PY="${0:A:h:h:h}/lib/alta_agent_repo.py"   # the repo's chart, read as JSON
GITHOST="${0:A:h:h}/install/alta-git-host"   # host-neutral helper in scripts/install/ (R-035)
PUSHGUARD="${0:A:h}/agent-precommit.sh"       # the R-019 push rule, one source of truth (--pre-push NAME URL)
fail=0; n=0
ok()   { (( QUIET )) || echo "OK   $*"; }
info() { (( QUIET )) || echo "INFO $*"; }
warn() { echo "WARN $*"; }
bad()  { echo "FAIL $*"; fail=1; }

[[ -d "$AGENTS_ROOT" ]] || { bad "$AGENTS_ROOT missing"; exit 1; }
[[ -x "$GUARD" ]] || bad "$GUARD missing or not executable"

for repo in "$AGENTS_ROOT"/*/chart.json(N:h); do
  name="${repo:t}"
  meta=$(/usr/bin/env python3 -I "$REPO_PY" meta "$repo" 2>/dev/null)
  privacy=$(/usr/bin/env python3 -I "$REPO_PY" privacy "$repo" 2>/dev/null || print personal)
  if [[ -z "$meta" ]]; then
    [[ -n "$want" && "$want" != "$name" ]] && continue
    n=$((n+1)); bad "$name: chart.json is not an Agent Chart of kind agent with one agent"; continue
  fi
  L=("${(@f)meta}"); id="${L[1]}"; owner="${L[2]}"; domain="${L[3]}"; ws="${L[4]}"; nf="${L[5]}"; files=("${(@)L[6,$((5 + nf))]}")
  cws=$(/usr/bin/env python3 -I -c 'import sys,json,os
c=json.load(open(sys.argv[1])); e=(c.get("agents") or {}).get("entries",{}).get(sys.argv[2])
print(os.path.expanduser((e or {}).get("workspace","")) if e else "-")' "$CFG" "$id" 2>/dev/null)
  [[ -n "$want" && "$want" != "$id" && "$want" != "$name" ]] && continue
  n=$((n+1)); p="$name ($id)"
  [[ -n "$cws" ]] || { bad "$p: $CFG does not parse"; cws="-"; }
  [[ -n "$id" && -n "$owner" && -n "$domain" ]] || bad "$p: chart.json needs author (the owner), and its agent an id and a domain"
  [[ "$name" == "$owner-$domain" ]] || warn "$p: folder should be <owner>-<domain> = $owner-$domain (R-018)"
  [[ "$id" == "$domain" ]] || warn "$p: agent id differs from domain '$domain' (R-018; renamed at its migration step)"

  if git -C "$repo" rev-parse --is-inside-work-tree >/dev/null 2>&1 && [[ "$(git -C "$repo" rev-parse --show-toplevel)" == "${repo:A}" ]]; then
    git -C "$repo" rev-parse -q --verify HEAD >/dev/null || warn "$p: no commit yet"
    remotes=("${(@f)$(git -C "$repo" remote)}"); remotes=(${remotes:#})
    if (( ${#remotes} == 0 )); then ok "$p: local git, no remote"
    else
      for r in $remotes; do
        u=$(git -C "$repo" remote get-url "$r" 2>/dev/null)
        if [[ "${u:l}" == *altasystem-ai* || "${u:l}" =~ '(^|[/:])alta-system/' ]]; then bad "$p: personal repo has remote $r under a shared group (promotion only, R-019)"
        elif (cd "$repo" && "$PUSHGUARD" --pre-push "$r" "$u" </dev/null >/dev/null 2>&1); then
          ok "$p: remote $r in the owner's private group (R-019 push guard)"
          if [[ "$privacy" == shareable ]]; then ok "$p: shareable chart (privacy: shareable): its hosted repo may be public"
          elif vis=$("$GITHOST" visibility "$u" 2>/dev/null) && [[ -n "$vis" ]]; then
            [[ "$vis" == private ]] && ok "$p: hosted repo is private" || bad "$p: personal-content repo is $vis on its host, must be private (R-019; set \"privacy\": \"shareable\" in chart.json to share it)"
          else info "$p: hosted visibility not checked (offline, no gh/glab, or not logged in)"; fi
        else bad "$p: personal repo has remote $r outside the owner's private group (refused by the R-019 push guard)"; fi
      done
    fi
    [[ -z "$(git -C "$repo" status --porcelain)" ]] && ok "$p: clean" || warn "$p: uncommitted changes"
  else bad "$p: not its own git repo"; fi

  if [[ "$(git -C "$repo" config core.hooksPath 2>/dev/null)" != "hooks" || ! -x "$repo/hooks/pre-commit" ]]; then
    bad "$p: privacy hook not wired (hooks/pre-commit + core.hooksPath=hooks)"
  elif grep -q 'agent-precommit.sh' "$repo/hooks/pre-commit"; then ok "$p: shared privacy hook wired"
  else warn "$p: local privacy hook (not the shared agent-precommit.sh)"; fi
  if ! { [[ -x "$repo/hooks/pre-push" ]] && grep -q -- '--pre-push' "$repo/hooks/pre-push"; }; then
    bad "$p: personal repo without the R-019 pre-push guard (run agent-sync.sh $id)"
  fi

  if [[ -x "$GUARD" ]]; then
    if msg=$("$GUARD" --scan-tree "$repo" 2>&1); then ok "$p: tracked tree passes the privacy guard"
    else bad "$p: tracked tree fails the privacy guard: ${msg//$'\n'/; }"; fi
  fi

  if [[ "$cws" == "-" ]]; then bad "$p: agent '$id' not in $CFG"
  elif [[ "${cws:A}" != "${ws:A}" ]]; then bad "$p: openclaw workspace $cws != $ws (workspace-<agent id>)"
  else ok "$p: registered in OpenClaw"; fi
  if [[ -d "$ws" ]]; then
    items=()
    for f in $files; do [[ -e "$repo/${f%%$'\t'*}" ]] && items+=("$f"); done   # "<repo path><TAB><workspace path>"
    for d in "$repo"/skills/*(N/) "$repo"/scripts/*(N); do items+=("${d#$repo/}"$'\t'"${d#$repo/}"); done
    nl=0
    for item in $items; do
      rel="${item#*$'\t'}"; x="$ws/$rel"; y="$repo/${item%%$'\t'*}"
      if [[ -L "$x" ]]; then bad "$p: $rel is a symlink; OpenClaw skips files outside the workspace (run agent-sync.sh $id)"
      elif [[ ! -e "$x" ]]; then bad "$p: $rel missing from the workspace (run agent-sync.sh $id --dry-run)"
      elif diff -rq "$y" "$x" >/dev/null 2>&1; then nl=$((nl+1))
      else warn "$p: $rel in the workspace differs from the repo (agent-sync.sh $id --dry-run, then --adopt or --force)"; fi
    done
    (( nl == ${#items} )) && ok "$p: $nl definition item(s) installed, identical to the repo"
    for f in "$ws"/*(N@); do [[ -e "$f" ]] || bad "$p: broken link $f"; done
  else bad "$p: workspace missing $ws"; fi
done
[[ -n "$want" && $n -eq 0 ]] && bad "no agent repo matches '$want'"
(( QUIET )) || echo "$n agent repo(s) checked"
exit $fail
