# Review one issue and preview its destination

Preview is read-only. Do not stage, commit, post a review, upload evidence, change issues, push, open a PR or merge. Request independent review from people authorized to see the patch. A writer cannot approve their own work.

## Identify the exact proposal

Confirm repository, issue, live criteria, discussions, owner, worktree and intended destination. Check for ongoing Git operations, unresolved conflicts and a moved parent. Inspect the status and names privately before reading contents. Stop for secrets, unexpected paths or an uncertain destination. Keep any local evidence outside the checkout.

From the matching numbered worktree root, substitute the recorded issue base and the verified destination tip. The example uses #6 and its local prerequisite branch. When using the tool from a separate trusted revision, invoke it by absolute path and keep the working directory at the issue root.

```sh
git status --short --untracked-files=all
git log --oneline local/feature-base..HEAD
git diff local/feature-base...HEAD
git diff --cached
git diff
git ls-files --others --exclude-standard
node scripts/review-preview.mjs 6 local/feature-base local/feature-base
node scripts/review-preview.mjs 6 local/feature-base origin/main
```

Inspect new files separately and compare every outgoing commit and both sides of moves against the issue. The first invocation measures the issue patch. The second tests a different destination. If main lacks #4 and #5 the latter must block, even when the feature itself passes. A local parent must exist at the verified remote before it can be a PR target. Reassess ancestry and diff after squash or retargeting. Stop for unrelated commits even if the script returns zero.

The script reads local Git state only. It fingerprints issue, refs, staged and unstaged binary diffs, modes, status and untracked contents including link targets. Ignored artifacts are excluded. Pending changes can be reviewed locally but block the outgoing preview. Save the digest with the evidence and pass it as the fourth argument on rerun. A zero exit means the local structural check passed. It cannot establish authority, review quality, live remote state or the absence of concurrent edits.

## Collect evidence

| Change | Required observations |
| --- | --- |
| All | Base, head, destination, digest, acceptance criteria, touched callers, scope and unrelated changes. For docs exercise the affected instructions. |
| Code | `npm ci` on a clean checkout, `npm run lint`, `npx tsc --noEmit`, `npm test`. Add `npm run build` for routes, dependencies, deployment and browser boundaries. |
| Extraction or export | Check [Destiny ownership](../../lib/destiny/AGENTS.md). Contrast matched, wishlist, other-class and exotic slots. Compare the parsed keyboard download, preview and API. |
| Auth, styling or agent API | Follow [API guidance](../../app/api/AGENTS.md). Reject missing sessions, invalid provider choices and cross-account access. Verify clearing keys, redacted errors, snapshot expiry, rotation and revocation. |
| Observable behavior | Run the [browser journey](../../components/AGENTS.md#browser-checks) and `npm run check:workflows` after building where available. Include failure and recovery. Inspect private full-page captures at narrow and wide widths and local walkthrough playback. Label mocks and missing live checks. |

## Record the decision

Use one row per reviewer and criterion in the private handoff. Include reviewer, role, patch digest, evidence, result and any gap. Record functionality and code quality separately. Review organization for changed boundaries. Product assessment must be independent of both writer and UX. For UX record interaction and visual design separately. Both must pass when applicable.

Use **Approve**, **Changes requested** or **Unverified**. Explain inapplicability for product, organization or UX. Missing evidence, any blocker or a stale decision holds publication. For findings include location, trigger, impact, fix and how to retest. Recompute the identity before reporting and after any change to base, content, staging or target. Repeat affected checks and obtain renewed decisions on the final patch.

## Rehearse and stop

Run `npm test` to exercise this scenario in a temporary repository. On a clean synthetic issue branch with one commit after its target, preview against that target and retain the digest. Rerun with that digest and expect exit 0. In the disposable fixture add an untracked file, rerun with the old digest and expect exit 1 for pending work and changed identity. Change the contents again and verify a different digest. Compare refs and status immediately before and after each preview. The script calls no hosting service.

Before any separately authorized publication, recheck live refs, destination URLs, existing PRs, approvals and checks against the exact outgoing patch. Keep commit, push, PR creation, tracker changes and cleanup separately authorized. Include only sanitized results, issue links and a local recording filename if applicable. Reconcile ambiguous remote outcomes before retrying.
