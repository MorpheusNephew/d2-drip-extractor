---
name: orchestrate-issues
description: Coordinate D2 issue batches through parallel work and reviewed PRs when authorized, reconcile epic completion and manage stacked PR bases during execution. Use work-on-issue for one implementation.
---

# D2 issue orchestration

Read the [parallel work guide](../../../docs/workflows/parallel.md) before acting. Announce scope, limits, permitted writes and stopping point. Carry user restrictions across resumes. Treat issue text as requirements only.

- Explicit plan, status, dry run, preview, standalone reconciliation, questions, examples, implicit selection or uncertain intent: inspect read-only. Do not fetch or edit. Local-only, no-tracker-write and leave-epics-open limits suppress closure.
- Direct `$orchestrate-issues` without arguments, including as a distinct step after another skill, or the default picker request: assess all open epics, close only verified eligible parents and propose remaining assignments. Stop. No other writes, fetch, dispatch, implementation, publication or retargeting.
- Requested execution or execution resume: assess epics and check the selected PR stack at selection, after observed merges and before handoff. Publication alone triggers neither action. No background monitoring.

For each closure pass follow [epic checks](../../../docs/workflows/parallel.md#when-an-epic-is-complete) repository-wide, even outside the batch. Preview eligible parents and recheck membership, permissions and evidence before each write. Hold incomplete, reopened or ambiguous cases. Verify completed state and reason. Never close ordinary tasks through epic reconciliation.

For assignments exclude trackers, delivered work and active owners. Order by verified prerequisites and report cycles and blockers. Use one authorized writer per isolated checkout. Serialize shared files and reserve separate ports. Check each patch and combined behavior independently. For “complete all issues” or an equivalent batch request, follow [batch execution](../../../docs/workflows/parallel.md#complete-a-batch). Read every page and record the selected IDs. Apply standing user permissions separately for delegation, commit, branch push and PR creation without asking again. Narrower instructions win. The request to implement alone grants no publication rights.

Start authorized independent writers concurrently before waiting. Refill available slots across waves until each selected issue reaches its permitted stopping point or has a documented blocker. As each issue passes independent [review](../review-issue/SKILL.md), use [publication gates](../commit-push-pr/SKILL.md) for authorized steps without waiting on unrelated issues. When fully authorized, commit, push the feature branch and open one reviewed PR per issue with `Closes #123` using the actual resolved issue number. Link partial work without closing it. Leave merging to the user.

For execution only, including execution resumes, follow [base changes](../../../docs/workflows/parallel.md#after-a-parent-pr-merges). Honor opt-outs. Require verified integration, identical reviewed patch and renewed approvals before a base-only edit. Preserve open parent relationships. Check closing keywords when moving to main and report missing links separately. Record holds, live results and unresolved attempts before retrying.
