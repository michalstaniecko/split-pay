---
name: prune-branches
description: Prune stale git branches and worktrees — delete merged ones, report orphans and ask. Use when the user asks to clean up, prune or tidy branches, worktrees or the repo, and as the final step after merging a PR.
---

Two verdicts per branch: **merged** (delete without asking) or **orphan** (inspect, report, ask). `main` and the branch checked out in the main worktree are out of scope.

## 1. Inventory

```sh
git fetch --prune origin
git worktree prune
git worktree list --porcelain
git for-each-ref --format='%(refname:short) %(objectname)' refs/heads refs/remotes/origin
```

Done when every local branch, every `origin/*` branch and every extra worktree (including sibling dirs like `../split-pay_*` and `.claude/worktrees/*`) is on one list.

## 2. Verdict

The repo squash-merges PRs, so ancestry alone misses most merged work. A branch is **merged** when its tip satisfies any of:

- `git merge-base --is-ancestor <tip> origin/main`
- a merged PR exists for it and the tip is that PR's head or an ancestor of it:
  `gh pr list --state merged --head <branch> --json number,headRefOid` → `git fetch origin pull/<n>/head` → `git merge-base --is-ancestor <tip> <headRefOid>`
- `git cherry origin/main <tip>` prints only `-` lines.

Everything else is an **orphan** — including a merged-PR branch with commits on top of the PR head.

A worktree is **merged** only when its branch is merged *and* `git -C <path> status --porcelain` is empty. A dirty worktree is an orphan whatever its branch.

Done when every item from step 1 has a verdict.

## 3. Prune merged

- worktree: `git worktree remove <path>` (no `--force`)
- local branch: `git branch -D <branch>` (`-D` because squash-merged tips are not ancestors of `main`)
- remote branch: `git push origin --delete <branch>`

Worktree before its branch. Run everything from the main worktree; when the session itself sits in a worktree being removed, leave it first (`ExitWorktree` or `cd` to the main worktree). A command that fails turns the item into an orphan.

## 4. Inspect orphans

For each orphan gather, before asking:

- `git log --oneline origin/main..<tip>` — commit count and subjects
- `git diff --stat origin/main...<tip>` — touched areas
- uncommitted changes in its worktree, if any
- `gh pr list --state all --head <branch>` — PR number and state
- last commit date

Read the diff enough to name the change in a few words (e.g. "OTP rate limit w API").

## 5. Report

Reply in the user's language, telegraphic, grammar optional. Counts for what was pruned, one line per orphan, then the question. Details only on request.

```
Usunięte: 6 br lok, 3 zdal, 2 wt.
Sieroty:
- feat/x — 3 commity, rate limit OTP w api, PR #164 open, 12d
- wt ../split-pay_screenshots (chore/store-screenshots) — brudny, 4 pliki, skrypty screenshotów
Co z nimi? (usuń / zostaw / PR)
```

Act on the answer with step 3's commands; deleting an orphan's dirty worktree needs `--force` and the user's explicit go-ahead for that worktree.
