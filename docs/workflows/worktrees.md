# Start, sync and retire an issue checkout

Run these steps in the selected D2 repository. The issue number, verified base and exact checkout form the handoff. Keep the primary checkout on main.

## Resolve before editing

1. Read the issue, current criteria, owner, blocking work, handoff and open PRs. Check the fetch and push destinations privately against the intended owner and repository. Stop on a mismatch or ambiguous destination. Confirm the live default and tip with `git ls-remote --symref origin HEAD`. Match the full HEAD ref. D2 expects `refs/heads/main`.
2. Inspect `git worktree list --porcelain`, local heads and `git ls-remote --heads origin`. Match the whole issue number, for example `issue/9-` excludes 90. A directory name alone is insufficient. Confirm the current writer has released the checkout. Stop for ambiguous matches, a lock, missing registration or active Git operation.
3. For a registered checkout, run `git -C "$checkout" status --short --branch --untracked-files=all`, inspect staged and unstaged diffs, the upstream and the recent log. Resume there without disturbing existing edits. For an unattached local branch use `git worktree add "$checkout" "$branch"`. If only a remote branch exists, fetch and verify its exact tip before creating a tracking checkout.
4. For new independent work use the [root example](../../AGENTS.md#one-issue-per-worktree). Verify the fetched tip against the live remote immediately before creation. On a stack, verify the designated parent contains every required change and use its full SHA in place of origin/main. Record the base before edits. Verify the new root, branch, HEAD and clean status. Use `checkout` as the variable name because zsh reserves `path` for executable lookup.
5. Inspect `git log --oneline "$base"..HEAD` and `git diff "$base"...HEAD` plus staged, unstaged and untracked work. For #6 and #7 the shared base must contain #4 and #5. If either is absent, hold dependent work. A diff against main alone would include prerequisite changes.

## Sync only when requested

In a clean released checkout, verify the remote as above and run `git fetch origin refs/heads/main`. Save `source_sha=$(git rev-parse FETCH_HEAD)` and verify the live tip still matches. Record the current HEAD. Inspect `git merge-base --is-ancestor` in both directions. Exit 1 means no ancestry and larger codes are errors.

- If the source is already present, stop. If the branch can advance directly, use `git merge --ff-only "$source_sha"`.
- If histories diverge, review both sides. For a stack update parents first. A changed or missing prerequisite blocks the child until its new base is verified. With authorization to integrate, merge the pinned source normally. Never rewrite or publish the branch as part of a local sync.
- On conflict inspect `git status` and `git diff --name-only --diff-filter=U`. Preserve pre-existing work. In a previously clean checkout, abort only the merge you started with `git merge --abort` and confirm the recorded HEAD and clean state. Agree on the intended combined behavior, retry the pinned merge and resolve only reviewed files. Recheck both ancestors, the new issue diff and verification before handoff.

## Audit before cleanup

An audit is read-only. Compare all local and remote heads, including branches without checkouts, against the **live** default. If the live commit is unavailable locally, record unknown and request a separate fetch. Require ancestry or verified equivalent integration after squash. A closed issue or local integration merge alone is insufficient.

Inspect `git status --ignored=matching --untracked-files=all --short` privately, local config and environment file presence, running servers and ports, locks, active operations, unsaved evidence and handoffs. Report categories without values. Retain primary, recovery, integration and prerequisite refs, dirty or active checkouts, unknown ownership and unmerged work. Record the reason for each decision.

For explicitly requested local cleanup, recheck the same facts immediately. Remove only an eligible released checkout from outside it with `git worktree remove "$checkout"`. For separately authorized branch cleanup, use `git branch -d "$branch"` only after confirming integration. Stop on refusal. Remote deletion requires separate explicit approval of the exact destination and tip. Never force cleanup.

## Rehearse safely

Run `sh scripts/rehearse-worktrees.sh` from the root. It creates its own temporary local bare remote and working copies, uses synthetic commits and cleans up its temporary directory. Expect a simulated conflict followed by a clean retry. No repository credentials, hosting service or personal Git configuration are required.
