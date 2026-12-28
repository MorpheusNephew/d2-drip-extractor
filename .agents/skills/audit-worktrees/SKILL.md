---
name: audit-worktrees
description: Inventory D2 worktrees and local and remote branches. Preview retention by default or retire explicitly authorized integrated work.
---

# D2 worktree audit

Read the [cleanup rules](../../../docs/workflows/worktrees.md#audit-before-cleanup). Audit, preview and dry run are read-only. State scope first. D2 cleanup covers eligible linked checkouts. Branch deletion needs separate approval, including exact destination and tip for any remote deletion.

1. Verify repository identity, all fetch and push URLs, live default and heads, local tips, upstreams and tracking refs. Match exact ref names. Check protections, open PR heads and bases, stacked dependencies and handoffs. Test exact tip ancestry against live main. Hold divergent, missing or uncertain evidence.
2. Parse `git worktree list --porcelain -z`. In each checkout check operations, locks, services and `git --no-optional-locks status --porcelain=v1 --untracked-files=all --ignored=matching --ignore-submodules=none`. Inspect NUL-delimited `git ls-files -v -z` for lowercase tags or S. Hold possible hidden edits. Preserve primary, invoking, recovery, integration and prerequisite refs, active or dirty work and private or unknown ignored files. Report categories only.
3. For cleanup recheck all evidence before each step. Use the guide’s non-forced removal commands. Verify checkout absence before deleting an approved local branch. Never prune globally. For separately approved remote removal require a single matching destination, no mirror or automatic tags, a completed unprotected topic, unchanged tip and no dependencies. Use an exact lease, disable tag and submodule pushes, and verify absence on the live remote. Stop on rejection or uncertainty.
4. Repeat the inventory. Report pending edits, unpublished commits, verified removals and retained items with reasons.
