#!/bin/sh
# Disposable scenario only. No paths or remote names come from the caller.
set -eu
unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE GIT_COMMON_DIR GIT_OBJECT_DIRECTORY GIT_ALTERNATE_OBJECT_DIRECTORIES
export GIT_CONFIG_NOSYSTEM=1 GIT_CONFIG_GLOBAL=/dev/null GIT_ALLOW_PROTOCOL=file
export GIT_CONFIG_COUNT=0 GIT_TERMINAL_PROMPT=0
root=$(mktemp -d /tmp/d2-worktrees.XXXXXXXX)
trap 'rm -rf "$root"' EXIT
cd "$root"
export HOME="$root" GIT_AUTHOR_NAME=Fixture GIT_AUTHOR_EMAIL=fixture@example.invalid
export GIT_COMMITTER_NAME="$GIT_AUTHOR_NAME" GIT_COMMITTER_EMAIL="$GIT_AUTHOR_EMAIL"
git init -q --bare -b main origin.git
git clone -q origin.git primary
cd primary
echo initial > rule
git add rule
git commit -qm initial
git push -qu origin main
initial=$(git rev-parse HEAD)
git worktree add -q --no-track -b issue/4-rule ../rule "$initial"
echo eligible > ../rule/rule
git -C ../rule commit -qam eligibility
parent=$(git -C ../rule rev-parse HEAD)
git worktree add -q --no-track -b issue/5-layout ../layout "$initial"
git -C ../layout commit --allow-empty -qm layout
layout=$(git -C ../layout rev-parse HEAD)
if git merge-base --is-ancestor "$layout" "$parent"; then exit 1; else test "$?" = 1; fi
echo "Held child until both prerequisites are present"
git worktree add -q -b local/integration ../integration "$parent"
git -C ../integration merge -q --no-edit "$layout"
base=$(git -C ../integration rev-parse HEAD)
git merge-base --is-ancestor "$parent" "$base"
git merge-base --is-ancestor "$layout" "$base"
git worktree add -q -b issue/6-stylist ../child "$base"
git worktree add -q -b issue/7-agent ../agent "$base"
test "$(git -C ../agent rev-parse HEAD)" = "$base"
git worktree list --porcelain | grep -Fx 'branch refs/heads/issue/6-stylist'
test "$(git -C ../child branch --show-current)" = issue/6-stylist
echo outfit > ../child/look
git -C ../child add look
git -C ../child commit -qm stylist
test "$(git diff --name-only "$base"...issue/6-stylist)" = look
tip=$(git -C ../child rev-parse HEAD)
git clone -q ../origin.git ../other
echo current > ../other/rule
git -C ../other commit -qam update
git -C ../other push -q origin main
git fetch -q origin refs/heads/main
source_sha=$(git rev-parse FETCH_HEAD)
test "$(git ls-remote origin HEAD | cut -f1)" = "$source_sha"
(
 cd ../child
 test -z "$(git status --porcelain)"
 if git merge -q --no-edit "$source_sha"; then exit 1; fi
 test "$(git diff --name-only --diff-filter=U)" = rule
 git merge --abort
 test "$(git rev-parse HEAD)" = "$tip"
 test -z "$(git status --porcelain)"
 if git merge -q --no-edit "$source_sha"; then exit 1; fi
 test "$(git diff --name-only --diff-filter=U)" = rule
 echo 'current eligible' > rule
 git add rule
 git commit -qm 'retain both rules'
 git merge-base --is-ancestor "$tip" HEAD
 git merge-base --is-ancestor "$source_sha" HEAD
)
git worktree add -q -b issue/8-done ../done "$initial"
git push -q origin issue/8-done
git worktree add -q -b issue/9-dirty ../dirty "$initial"
echo draft > ../dirty/notes
git branch backup/recovery "$initial"
git -C ../agent commit --allow-empty -qm agent
git -C ../integration merge -q --ff-only issue/7-agent
snapshot() {
 git show-ref
 git worktree list --porcelain
 git ls-remote origin
}
snapshot > ../before
# Read-only audit and local-only resume of the existing child.
git merge-base --is-ancestor issue/8-done "$source_sha"
test -z "$(git -C ../done status --porcelain --ignored)"
test -n "$(git -C ../dirty status --porcelain)"
git merge-base --is-ancestor issue/7-agent local/integration
if git merge-base --is-ancestor issue/7-agent "$source_sha"; then exit 1; else test "$?" = 1; fi
git -C ../child status --short
test "$(git -C ../child branch --show-current)" = issue/6-stylist
snapshot > ../after
cmp ../before ../after
git ls-remote origin > ../remote
git worktree remove ../done
git branch -d issue/8-done
git ls-remote origin > ../remaining
cmp ../remote ../remaining
test "$(cat ../dirty/notes)" = draft
test "$(git branch --show-current)" = main
test "$(git rev-parse HEAD)" = "$initial"
git rev-parse --verify backup/recovery >/dev/null
echo "PASS: sync recovered, audit preserved refs, local cleanup retained remote and pending work"
