# Engineering workflows

Start with the current checkout’s [working agreements](../../AGENTS.md) and the guidance for the files being changed. Each row is usable from a terminal with Git and the project toolchain. The optional Codex skills live in `.agents/skills/`. Use them directly in a trusted checkout or follow the manual column without Codex. The checkout defines the commands, boundaries and permissions.

| Task | Optional workflow | Without a skill |
| --- | --- | --- |
| Trace existing behavior | [`discover-architecture`](../../.agents/skills/discover-architecture/SKILL.md) | Pin the revision and follow one task through callers, authorization, data owners and recovery. Cite evidence and label unknowns. |
| Place a new behavior | [`project-structure`](../../.agents/skills/project-structure/SKILL.md) | Trace the caller and owner using the example below and the [component rules](../../components/AGENTS.md). |
| Start or resume an issue | [`work-on-issue`](../../.agents/skills/work-on-issue/SKILL.md) | Read acceptance criteria, inspect `git worktree list --porcelain`, verify ownership and follow the numbered checkout example in the root guide. |
| Update a branch | [`sync-default`](../../.agents/skills/sync-default/SKILL.md) | Verify the live default and the recorded parent. Check status and ancestry. Merge only a verified source into a clean, authorized target. |
| Audit the repository | [`audit-repo`](../../.agents/skills/audit-repo/SKILL.md) | Pin the revision, trace user tasks through their tests and check open and closed issues and PRs for duplicates. Report findings read-only unless explicitly asked to file verified gaps. |
| Inspect worktrees | [`audit-worktrees`](../../.agents/skills/audit-worktrees/SKILL.md) | Compare tips to live main, inspect ignored state, unmerged commits and active work. Report retention decisions before cleanup. |
| Coordinate a batch | [`orchestrate-issues`](../../.agents/skills/orchestrate-issues/SKILL.md) | List prerequisites, one owner per checkout, ports and overlapping paths. Verify each issue and then the combination. Follow the [epic checks](#epic-checks) before closing any parent. |
| Exercise a player task | [`validate-workflows`](../../.agents/skills/validate-workflows/SKILL.md) | Run `npm ci`, `npm test` and the [browser checks](../../components/AGENTS.md#browser-checks). Follow the [Destiny fixture](../../lib/destiny/AGENTS.md#check-a-small-synthetic-collection) through the download. |
| Review a change | [`review-issue`](../../.agents/skills/review-issue/SKILL.md) | Independently compare the complete patch to its criteria and the [API rules](../../app/api/AGENTS.md). Record the verdicts required by [verification and review](../../AGENTS.md#verification-and-review). |
| Preview publication | [`commit-push-pr`](../../.agents/skills/commit-push-pr/SKILL.md) | List outgoing commits and files against the proposed target. Match evidence to that exact revision. Preview only until each write is requested. |

For a read-only first run, ask `$audit-worktrees` for an inventory or run `$orchestrate-issues plan`. Confirm the selected path is in this worktree. After syncing, check for new packages before continuing. Each skill has a SKILL.md and picker metadata in agents/openai.yaml. Update both together when changing invocation behavior.

## Example: add outfit preferences

1. Start at [OutfitStylist](../../components/drip/outfit-stylist/outfit-stylist.tsx). If a preference changes the existing generation request, extend [useOutfit](../../components/drip/outfit-stylist/hooks/use-outfit.ts). For an independent local workflow add `hooks/use-preferences.ts` alongside it, export `usePreferences` through the [hook barrel](../../components/drip/outfit-stylist/hooks/index.ts) and import it from `./hooks`. Keep the [component barrel](../../components/drip/outfit-stylist/index.ts) limited to public UI.
2. Put a new field’s layout in [the component CSS Module](../../components/drip/outfit-stylist/outfit-stylist.module.css). For behavior shared by Header and DripClient follow [useGuardianSession](../../components/hooks/use-guardian-session.ts) and its [shared barrel](../../components/hooks/index.ts). Keep keys out of shared session state.
3. Follow the POST into [the handler](../../app/api/outfit/route.ts). Keep upstream credentials and HTTP calls in [the provider adapter](../../app/api/outfit/provider.ts). Share only browser-safe [selection logic](../../lib/destiny/outfit.ts). Check the imports and re-exports with `git grep -nE 'useGuardianSession|useOutfit|generateOutfit|outfit/provider' -- components app/api/outfit lib`. No client import chain should reach the adapter.
4. Run lint, TypeScript, the fixture tests and production build. Exercise a valid selection and an invalid index. Check a provider switch clears the key.

## Epic checks

Use `$orchestrate-issues plan` for a read-only proposal. Running `$orchestrate-issues` without arguments or choosing the default picker request closes eligible epics across the repository, then proposes remaining assignments and stops. This can include epics outside the batch. It never starts work or retargets PRs in that step. Questions, quoted examples and automatic skill selection do not trigger closure.

For a manual assessment, check all pages of native sub-issues and checklist children. Confirm each child closed as completed, verify its changes reached the default branch or its deliverable exists, and check the parent’s own criteria. Hold incomplete or ambiguous cases. For an authorized closure, preview eligible parents, recheck the live evidence and permissions, close only verified parents as completed and confirm the result. Honor local-only, no-tracker-write and `leave epics open` requests.

## Resolve optional procedures

Start at the working directory and walk up to this trusted checkout’s root. At each level inspect `.agents/skills/<name>/SKILL.md` and `.codex/skills/<name>/SKILL.md`. Honor an explicitly selected source. Otherwise prefer the nearest applicable repository definition. Check enabled status, resolved location, version and supporting files. Stop and report conflicts at equal precedence, broken paths, disabled packages or ambiguous ownership. Never mix references across copies or borrow a sibling worktree’s definition.

If no project copy applies, check for a trusted personal installation or use the table alone. For an adoption trial, record the previously selected version privately. Check out the candidate’s reviewed full commit in an isolated directory, run its own checks and point one disposable project session directly at the complete package there. Compare a normal scenario and a denied operation with the manual workflow. Verify which source a fresh session actually selects. End the trial by dropping the override and confirming the prior source still resolves unchanged. Do not overwrite personal packages, commit private procedures or install a runtime dependency.
