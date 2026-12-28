---
name: sync-default
description: Integrate the live D2 default into a selected checkout while preserving history and local work. For status or preview requests inspect only.
---

# D2 sync default

Read [worktree setup and sync](../../../docs/workflows/worktrees.md). Resolve the selected checkout without switching branches. Record root, branch, HEAD, upstream, pending files and operations. Stop on detached, locked, dirty, unresolved or ambiguous state. Verify origin and its live symbolic HEAD, the exact same-name remote tip or confirmed absence, and any stack parent.

1. For a requested sync fetch only the verified default, pin its full SHA and compare with the live ref. Stop on drift. Check ancestry in both directions. Distinguish Git errors from a negative result.
2. If already integrated verify and report. If behind use `git merge --ff-only --no-autostash --no-overwrite-ignore "$source_sha"`. Hold diverged main. On a clean related feature branch preview with `git merge-tree --write-tree HEAD "$source_sha"` before an authorized merge. Follow the conflict checks in the guide. Never reset, stash or rebase user work.
3. Verify branch, ancestry, diff, tests and preserved edits. Recheck repository skills after sync. Report old and new tips and blockers. Do not retarget PRs or publish during local sync. For an explicitly requested push use the [publication checks](../commit-push-pr/SKILL.md) on an existing feature branch only.
