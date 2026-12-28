---
name: commit-push-pr
description: Prepare or perform explicitly requested D2 commits, feature branch pushes and GitHub pull requests. Use for publication previews and approved publication.
---

# D2 publication

Read the [publication gates](../../../docs/workflows/review.md) and [root rules](../../../AGENTS.md#verification-and-review). List authorized steps. Default to a read-only preview. Commit, push and PR creation each need authority. Never infer permission to merge, change the tracker, edit a PR or retire branches.

1. Confirm the issue, exact intended files and live destination. Review the complete patch and outgoing history for private data, generated output and unrelated work. Commit only approved paths after checking the index. Stop on mixed ownership. Verify the resulting commit and remaining work.
2. Before publishing, require passing checks and independent [issue review](../review-issue/SKILL.md) for the exact committed patch and pinned base. Recheck after hooks or base movement. Verify one matching push URL, no mirror, no extra refs and no conflicting PR or upstream. For a stack confirm the reviewed parent is live and included.
3. Immediately recheck the branch, head, base and remote destination. Push only the pinned feature commit with normal hooks, no tags or submodules, proven fast-forward ancestry and an exact lease against the observed SHA or confirmed absence. Stop on rejection. Verify the live tip.
4. Recheck existing requests by repository, head and base. Reuse an exact match. For a new PR summarize the incremental work, checks, independent decisions and gaps. Include a separate `Closes #123` line per fully resolved issue using its actual number. Use plain links for partial work. Recheck the closing lines when a stacked PR moves to main. Report missing lines if edits are outside scope.
5. Verify URL, head, base, issue linkage and hosted checks. Report pending results. Reconcile uncertain responses before retrying. Never upload private evidence.
