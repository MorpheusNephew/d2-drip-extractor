---
name: review-issue
description: Independently review one D2 issue, worktree or PR and verify the proposed patch and destination without publishing.
---

# D2 issue review

Follow the [review guide](../../../docs/workflows/review.md). Stay read-only on GitHub and preserve the checkout. Confirm issue criteria, target, reviewed parent, branch, head and applicable nested rules. Examine full incremental changes, every outgoing commit, staged and unstaged changes and new files. Stop on sensitive content or ambiguous scope.

Run `node scripts/review-preview.mjs ISSUE BASE TARGET` from the issue root with the actual number and verified commits. Retain the digest privately and recheck it before sign-off. Pending work can be reviewed but blocks the publication preview. A passing preview proves neither approval nor remote freshness.

Collect the guide’s evidence. Require independent functionality and code quality decisions, product review independent of the writer and UX reviewer, and separate interaction and visual judgments where applicable. A writer cannot approve their patch. Distinguish a focused review from full sign-off. Report each decision, evidence, blocking findings with location and reproduction, and remaining checks. Hold publication for missing or stale evidence and renew affected decisions after changes.
