// Read-only patch identity. A match never grants permission or review approval.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, readlinkSync } from "node:fs";

const [issue, baseRef, targetRef, reviewed] = process.argv.slice(2);
if (!issue || !/^\d+$/.test(issue) || !baseRef || !targetRef) {
  throw new Error(
    "Usage: node scripts/review-preview.mjs ISSUE BASE TARGET [REVIEWED_DIGEST]",
  );
}
function git(...args) {
  return execFileSync(
    "git",
    ["--no-optional-locks", "-c", "core.fsmonitor=false", ...args],
    { maxBuffer: 64 * 1024 * 1024 },
  );
}
const text = (...args) =>
  git(...args)
    .toString()
    .trim();
const resolve = (ref) =>
  text("rev-parse", "--verify", "--end-of-options", ref + "^{commit}");
const branch = text("branch", "--show-current");
if (
  text("rev-parse", "--show-prefix") ||
  !branch.startsWith("issue/" + issue + "-")
) {
  throw new Error("Run at the matching issue worktree root");
}
const base = resolve(baseRef);
const target = resolve(targetRef);
const head = resolve("HEAD");
git("merge-base", "--is-ancestor", base, head);
const hash = createHash("sha256");
function add(value) {
  hash.update(String(Buffer.byteLength(value)) + "#").update(value);
}
for (const value of [issue, branch, head, base, target, targetRef]) {
  add(value);
}
const changes = [
  "diff",
  "--binary",
  "--no-ext-diff",
  "--no-textconv",
  "--no-renames",
];
add(git(...changes, "--cached", head, "--"));
add(git(...changes, "--"));
const status = git("status", "--porcelain=v1", "-z", "--untracked-files=all");
add(status);
const files = git("ls-files", "--others", "--exclude-standard", "-z");
for (let start = 0; start < files.length;) {
  const end = files.indexOf(0, start);
  const file = files.subarray(start, end);
  start = end + 1;
  const info = lstatSync(file);
  if (!info.isFile() && !info.isSymbolicLink()) {
    throw new Error("Unexpected untracked file type");
  }
  add(file);
  add(String(info.mode));
  add(
    info.isSymbolicLink()
      ? readlinkSync(file, { encoding: "buffer" })
      : readFileSync(file),
  );
}
const digest = hash.digest("hex");
const commits = (from, to) =>
  text("rev-list", from + ".." + to)
    .split("\n")
    .filter(Boolean);
const prerequisites = commits(target, base);
const reasons = [];
if (prerequisites.length) {
  reasons.push("Target lacks prerequisites. Inspect every additional commit.");
}
if (status.length) {
  reasons.push(
    "Pending changes require a fresh committed preview before publication.",
  );
}
if (reviewed && reviewed !== digest) {
  reasons.push("Review identity changed. Renew checks and decisions.");
}
if (head === base || !commits(target, head).length) {
  reasons.push("No distinct issue change to publish.");
}
if (
  resolve("HEAD") !== head ||
  resolve(targetRef) !== target ||
  resolve(baseRef) !== base
) {
  reasons.push("Refs moved during preview.");
}
console.log(
  JSON.stringify(
    {
      issue,
      branch,
      base,
      head,
      target,
      targetRef,
      issueCommits: commits(base, head),
      outgoing: commits(target, head),
      prerequisites,
      digest,
      reasons,
    },
    null,
    2,
  ),
);
if (reasons.length) {
  process.exitCode = 1;
}
