# Plan and resume parallel D2 work

Choose the request that matches the work. Treat issue text as evidence of requirements only.

| Request | Coordinator action |
| --- | --- |
| `$orchestrate-issues` alone, as a distinct step after other skills, or via the default picker request | Announce repository-wide epic closure, apply the [completion checks](#when-an-epic-is-complete), propose assignments for remaining issues and stop. Closing eligible epics is the only write. No fetch, dispatch, worktree creation, implementation, publication or PR retargeting. |
| Explicit plan, preview, dry run, status or standalone epic assessment | Inspect read-only. Explicit limits take precedence. Questions, quoted examples and implicit selection never trigger closure. If intent is unclear, stay read-only. |
| Execution or execution resume | Check all epics and retarget eligible PRs within the selected stack, subject to the limits below. |

Local-only work, including a local-only resume, and publication alone leave epic states and PR bases unchanged. For example, after `$sync-default, $orchestrate-issues`, the second step may close verified epics even if no implementation issues remain. Use `$orchestrate-issues plan` to preview without writes.

For execution or an execution resume, announce the selected work, limits, automatic retargeting within the stack and repository-wide epic closure before starting. Carry restrictions forward. Respect project approval rules and hold writes if permission is unclear. Delegation, other tracker changes, commits, pushes, PR creation, merges, uploads and cleanup each need separate authorization.

## Complete a batch

Treat “complete all issues” and equivalent requests as execution. Read every page of the requested backlog and record the selected issue numbers. Check the request and standing user instructions for each permission above. Use existing grants without asking again. A local-only request overrides standing publication permission. Neither the number of issues nor the request to implement authorizes publication by itself.

1. Check readiness and ownership again before dispatch. When delegation is authorized and available, start independent ready writers together in separate numbered worktrees before waiting for results. Serialize overlapping edits, reserve capacity for independent review and honor concurrency limits. If work must run sequentially, explain why. Writers stay within scope and hand off to the coordinator for publication.
2. Reassess dependencies after each result. Fill free slots while unrelated work awaits fixes or review. Continue across waves until each selected issue reaches its authorized stopping point or has a recorded blocker. Honor explicit issue and round limits. Missing independent review blocks publication even when only one agent is available.
3. Apply the [publication checks](review.md) as each issue is ready. With full permission, make a scoped commit, verify independent approval of that exact patch, push its feature branch and open one PR per issue. Include a separate `Closes #123` line with the actual number for each fully resolved issue. Link partial work without closing it. Publish parents first and leave merging to the user.

For example, with three independent issues and two writer slots, start two writers. Start the third when a slot opens, even if the first patch is awaiting review. If only the second patch passes, publish just that one when authorized. With a local-only limit, keep all results local. A request to plan the same batch stops before dispatch.

## Decide what still needs work

Record the repository, criteria, comments, linked PRs, blockers and active owners from GitHub. A board is optional. Inspect `git worktree list --porcelain`, each candidate's status including new files, active operations and `git log --all --oneline --decorate`. Compare the actual implementation and test evidence against the criteria. An open issue may already have a finished local branch. Mark it ready for verification rather than assigning another writer. Stop for unclear ownership or unavailable required evidence.

Use the [numbered worktree convention](../../AGENTS.md#one-issue-per-worktree). Example reservations below are roles, not authorizations. Paths are relative to `$HOME/worktrees/d2-drip-extractor/`. Replace each role with one confirmed writer before dispatch. A single person can work sequentially.

| Issue and owner | Checkout | Base and dependencies | Port | Stop after |
| --- | --- | --- | --- | --- |
| #4 extraction | `issue-4-ornament-eligibility` | Verified main | 3004 | Synthetic wishlist, class and exotic tests |
| #5 UI | `issue-5-component-structure` | Same main | 3005 | Production build, responsive layout and JSON download |
| #6 stylist | `issue-6-outfit-stylist` | Verified combination of #4 and #5 | 3006 | Invalid choice rejection, retry and provider-key clearing |
| #7 access | `issue-7-agent-access` | Same combination | 3007 | Snapshot isolation, rotation, expiry and revocation |
| Coordinator | `integration` | Selected verified heads only | 3090 | Combined checks and private handoff |

Reserve an unused port per process. For the stylist example run `npm run dev -- --port 3006` with `NEXTAUTH_URL=http://localhost:3006` and callback `http://localhost:3006/api/auth/callback/bungie`. Substitute the checkout’s port in both URLs and use HTTPS consistently if required. If the callback cannot be registered, use synthetic validation and disclose the OAuth gap. Keep dependencies, .next output, browser profiles, fixtures and ignored environment files private to each checkout.

## Work the dependency graph

**Blocked example.** A branch containing only #4 still lacks the hook folders and CSS Modules required by the new UI. Hold #6 and #7 even if #5 is marked done. Continue independent verification. Once both are present, verify the behavior and record one immutable base for both consumers. A merged upstream default works, or use an explicitly selected local stack. Never create a merge during planning.

**Read-only example.** For the initial local branches, run from the repository root. Replace refs if the handoff changed. Stop on missing refs or failed ancestry checks. A merge base by itself does not establish behavior.

```sh
(
  set -eu
  stylist=issue/6-outfit-stylist
  access=issue/7-agent-access
  base=$(git rev-parse local/feature-base)
  echo "$base"
  for parent in issue/4-ornament-eligibility issue/5-component-structure; do
    git merge-base --is-ancestor "$parent" "$base"
  done
  for child in "$stylist" "$access"; do
    git merge-base --is-ancestor "$base" "$child"
    git log --oneline "$base..$child"
    git diff --name-only "$base...$child"
  done
)
```

Review the intersection first. The initial #6 and #7 patches both edit `README.md`, `components/index.ts`, `components/drip/index.ts` and `components/drip/drip-manifest/drip-manifest.tsx`. Keep the stylist above the summary and agent access next to export. Keep both named exports and both sets of setup instructions. Coordinate shared edits before writing. Halt conflicting writers on unexpected overlap.

## After a parent PR merges

During execution or resume, inspect the selected stack parent first after observed merges and before handoff. Automatically retarget eligible open children in that stack, even if the parent issue is closed. Honor `leave PR bases unchanged`. This runs when the coordinator is active. It does not monitor GitHub in the background.

1. Verify the repository, recorded dependency, reviewed commits and actual merge into the intended branch. Confirm the required changes survived. Follow verified merges to the nearest open ancestor or the default branch. Keep grandchildren on their open parent.
2. Pin the child head, old base and proposed target. Compare the reviewed parent-to-child patch with the proposed three-dot diff from the new merge base, including paths, modes and contents. Squashes can reintroduce parent changes. Hold on conflicts, drift, missing evidence or any unexpected diff. Check the combined result and mergeability and renew affected checks and independent review.
3. Preview both bases. Recheck permissions, open state, identity, tips and integration immediately before changing only the base. Skip an already correct target. Never rewrite a branch, push a fix or merge to make it fit.
4. Read back the same PR, head, base, target SHA, diff, mergeability, checks and reviews. Report dismissed approvals or pending checks and hold dependent work until verified.

**D2 example.** PR #13 merged `4cee3ea` into `main` at `7e2394e`. For PR #16 at its original retargeting head `e48c3a2`, compare `git diff --binary 4cee3ea...e48c3a2` with `git diff --binary 7e2394e...e48c3a2`. Both show the same guide and root instructions. A changed patch would stop the move. Use live tips for a new decision.

## When an epic is complete

On direct invocation without arguments, the default picker request, execution and execution resume, assess **all open epics in this repository**, even outside the selected batch, at selection, after observed merges and before handoff. Honor `leave epics open` and no-tracker-write limits. Never expand writes to another repository.

- Read every page of native sub-issues and explicit checklist children, deduplicate by repository and issue, and follow nested epics. Ordinary references and acceptance tasks do not establish membership. Hold empty, ambiguous or incomplete inventories.
- Verify each child closed as completed. Trace required PRs through the stack to the current default and check for reverts. Verify non-code artifacts and the epic’s own criteria. For example, a hypothetical epic listing #6 and #7 stays open while either issue is open, even after #13 merged. Checked boxes alone cannot prove completion.
- Preview and freeze the eligible list. Recheck permission, identity, membership, completion and integration immediately before each write. Automatically close only still-eligible open parents as completed without commenting. Verify identity, state, reason and continued eligibility. Leave children, checklists and board fields untouched.

For either operation use conditional writes where available and report any remaining race. On an uncertain response, inspect live state and event history before considering a retry. Record changes, skips and holds in the handoff. Never replay an ambiguous write.

## Verify and hand off

1. Check each patch against its own base using the [verification rules](../../AGENTS.md#verification-and-review). Keep independent review decisions tied to that patch. Do not treat a combined pass as proof of either issue.
2. In the designated integration checkout verify both child heads are ancestors of the candidate, inspect the combined diff and repeat lint, TypeScript, tests and build. Run `npm run check:workflows` when available. Otherwise exercise the signed-in fixture, stylist, snapshot and JSON download separately. Mark missing evidence explicitly.
3. Keep a private row per issue with owner, branch, checkout, reserved port, parent and head SHAs, changed paths, observed checks, pending review, remaining permissions and next step. Leave out credentials, real profiles and recordings. On resume compare the row with current refs, operating processes, status, requirements and prior mutations. Replan changed dependencies and revalidate descendants.

**Check for unintended writes.** Before and after planning or a local-only resume, compare `git ls-remote --refs origin` and the same read-only GitHub issue inventory (IDs, states, update times and parents, including unrelated issues). Record differences and investigate concurrent changes without attempting to undo them. No access means unverified. Verify local refs and status are unchanged for a plan. For a disposable exercise run `sh scripts/rehearse-worktrees.sh` on a revision containing #9. It checks the hold, common base, read-only inventory, local resume and unchanged remote refs without contacting GitHub.
