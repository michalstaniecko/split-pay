#!/usr/bin/env bash
# PreToolUse(Bash) hook: blocks `git commit` on main. See "Rules" in CLAUDE.md.
set -u

input=$(cat)
command=$(jq -r '.tool_input.command // ""' <<<"$input")
dir=$(jq -r '.cwd // "."' <<<"$input")

resolve() { case "$2" in /*) echo "$2" ;; "~"*) echo "$HOME${2#\~}" ;; *) echo "$1/$2" ;; esac; }

commit_dir() {
  local target=$dir
  while (($#)); do
    case "$1" in
      -C) target=$(resolve "$target" "${2:-}"); shift 2 ;;
      -c) shift 2 ;;
      -*) shift ;;
      commit) echo "$target"; return ;;
      *) return ;;
    esac
  done
}

segments=${command//&&/$'\n'}
segments=${segments//||/$'\n'}
segments=${segments//;/$'\n'}
segments=${segments//|/$'\n'}

while read -r segment; do
  read -ra words <<<"$segment"
  case "${words[0]:-}" in
    cd) dir=$(resolve "$dir" "${words[1]:-$HOME}") ;;
    git)
      target=$(commit_dir "${words[@]:1}")
      [[ -n $target ]] || continue
      if [[ $(git -C "$target" symbolic-ref --short -q HEAD) == main ]]; then
        echo "Blocked: git commit on main in $target. Create a worktree on a working branch from origin/main (see Rules in CLAUDE.md) and commit there." >&2
        exit 2
      fi
      ;;
  esac
done <<<"$segments"

exit 0
