# D2 Drip Extractor

Help a signed-in Guardian inspect their Destiny 2 cosmetics and download an accurate JSON snapshot. A change can look correct on screen and still break tools that consume the download. Check both when changing the data.

## Find the relevant guidance

Read this file and each nested AGENTS.md on the path to files you edit or review, in order. Check again when the scope expands. More specific guidance wins in its directory.

- [Browser and components](components/AGENTS.md) also applies to pages, layouts and global styles under `app/`.
- [API and authentication](app/api/AGENTS.md) also applies to `auth.ts`, `types/next-auth.d.ts` and `lib/bungie/`.
- [Destiny data](lib/destiny/AGENTS.md) also applies to `types/drip.ts` and Destiny helpers in `lib/utils/`.

Resolve skills from the nearest applicable package in this trusted worktree before using personal copies, unless the user explicitly selects another source. Recheck after syncing or changing worktrees. A picker attachment alone does not override the project copy.

See the [engineering workflow index](docs/workflows/README.md) for project examples and manual steps. A direct `$orchestrate-issues` request without arguments closes verified eligible epics across the repository and proposes assignments. Use an explicit plan for a read-only assessment. Respect opt-outs and approval rules. Keep remote branches intact unless separately authorized.

## Trace the change

Start with the [README](README.md) for setup. This is one Next.js App Router application using TypeScript, React, CSS Modules, Tailwind and npm. Use the committed lockfile.

Follow the affected path before editing. The home page renders `DripClient`, which requests `/api/drip`. The route uses the NextAuth session and calls `loadOwnedCosmetics`. The browser renders the response and downloads it through `DataExport`. The catch-all Bungie proxy is a separate request path.

## Working agreements

### One issue per worktree

Keep the primary checkout on `main`. Before editing, read the GitHub issue and its acceptance criteria. Run `git worktree list --porcelain` and `git branch --list 'issue/*'`. Reuse the matching worktree and inspect its status before resuming. If the branch already exists without a checkout, attach it with `git worktree add "$checkout" "$branch"`. Preserve outstanding changes.

Follow the [worktree lifecycle](docs/workflows/worktrees.md) for resuming, branch updates and retention. For a new independent issue, fetch the base and create a local branch. Substitute the actual issue number and a short slug in this example.

```sh
issue=42
slug=example
branch="issue/$issue-$slug"
checkout="$HOME/worktrees/d2-drip-extractor/issue-$issue-$slug"
git fetch origin main
git worktree add --no-track -b "$branch" "$checkout" origin/main
cd "$checkout"
npm ci
```

- Keep each issue's edits, dependencies and build output inside its worktree. Run commands from that directory. Use a distinct port per running app, for example `npm run dev -- --port 3042`. Match NEXTAUTH_URL and the registered Bungie callback to that origin. Keep local secrets outside version control.
- Use the [parallel work plan](docs/workflows/parallel.md) for independent issues. When an issue depends on unmerged changes, record its prerequisite issues and exact base commit. Start from that base instead of duplicating prerequisite edits. Review only the issue diff against its recorded base. Recheck against current main once prerequisites land.
- At handoff, record the issue, branch, worktree path, base, status, checks and remaining work. Before cleanup, inspect untracked files, local configuration and unmerged commits. Preserve pending work and never force-remove an active worktree.

### Scope and quality

- Preserve unrelated edits. Keep the patch focused and reuse existing helpers. Give each domain rule one owner. Explain significant new dependencies or abstractions.
- Use descriptive names, explicit control flow and braces around conditional and loop bodies. Keep strict TypeScript checks useful by narrowing unknown inputs at boundaries.
- Keep credentials, real profiles, exports and private browser evidence out of Git. Use synthetic data in examples and tests.

## Verification and review

- Install with `npm ci` when needed. For code changes run `npm run lint` and `npx tsc --noEmit`. Run `npm run build` for production build, routing, dependency or server/client boundary changes. Run `npm test` when the branch provides it.
- Use `npm run dev` or `npm run dev-https` with the matching OAuth callback. Exercise the changed task from its usual entry point through the result, including a failure and recovery. Follow the relevant directory checks. For documentation alone verify paths, commands and claims against the repository.
- Review the full diff, including new files, for scope, duplication and accidental data exposure. Report what passed, what failed, simulated dependencies and anything unverified.
- Before pushing or opening a PR, obtain independent review of the final patch against its base. Record separate decisions on functionality, code quality and applicable product and UX concerns. Recheck affected decisions when the patch or base changes. If review is unavailable, report the gap and hold publication.
- For visible changes, keep a sanitized walkthrough recording local and summarize the task, result and filename in the PR. Explain any missing evidence. Never include live OAuth flows or personal account details in recordings.
- For each issue a PR fully resolves, include `Closes #123` with the actual issue number in its description. Verify the closing keywords when a stacked PR moves to main. Link partial work without closing it.

## Code organization

- Group files by the behavior they own. Keep private helpers and tests beside their caller. Move reusable code to the nearest shared owner when a second caller needs it.
- Use explicit named exports in folder entry points. Import through the entry point from outside a component folder and directly from sibling files inside it to avoid cycles. Use `@/` for cross-directory imports and `import type` for types. Keep server-only dependencies out of browser-safe entry points.
- Reuse shared contracts for wire data. Keep framework-required default exports. Remove superseded code after migrating callers and avoid unrelated file moves.
