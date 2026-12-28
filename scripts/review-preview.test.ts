import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";

test("preview detects stale evidence and extra history without mutating the repository", (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "d2-review-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const env: NodeJS.ProcessEnv = {
    NODE_ENV: "test",
    PATH: process.env.PATH,
    HOME: cwd,
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_ALLOW_PROTOCOL: "file",
  };
  const git = (...args: string[]) =>
    execFileSync(
      "git",
      [
        "-c",
        "user.name=Fixture",
        "-c",
        "user.email=test@example.invalid",
        ...args,
      ],
      { cwd, env, encoding: "utf8" },
    );
  git("init", "-q", "-b", "main");
  git("commit", "-qm", "base", "--allow-empty");
  git("switch", "-qc", "parent");
  git("commit", "-qm", "parent", "--allow-empty");
  git("switch", "-qc", "issue/6-stylist");
  const file = join(cwd, "example");
  writeFileSync(file, "one");
  git("add", "example");
  git("commit", "-qm", "issue");
  const state = () => [
    git("show-ref"),
    git("status", "--porcelain"),
    git("diff", "--binary"),
    git("diff", "--cached", "--binary"),
  ];
  const preview = (target: string, status: number, digest?: string) => {
    const before = state();
    const args = [resolve("scripts/review-preview.mjs"), "6", "parent", target];
    if (digest) {
      args.push(digest);
    }
    const result = spawnSync(process.execPath, args, {
      cwd,
      env,
      encoding: "utf8",
    });
    assert.equal(result.status, status, result.stderr);
    assert.deepEqual(state(), before);
    return JSON.parse(result.stdout);
  };
  const original = preview("parent", 0);
  assert.equal(preview("parent", 0, original.digest).digest, original.digest);
  assert.equal(preview("main", 1).prerequisites.length, 1);
  const added = join(cwd, "pending");
  writeFileSync(added, "new");
  const dirty = preview("parent", 1, original.digest);
  assert.match(dirty.reasons.join(" "), /identity changed/);
  writeFileSync(added, "revised");
  assert.notEqual(preview("parent", 1).digest, dirty.digest);
  git("add", "pending");
  const staged = preview("parent", 1);
  writeFileSync(file, "two");
  assert.notEqual(preview("parent", 1).digest, staged.digest);
  git("add", "example");
  git("commit", "-qm", "change");
  const stale = preview("parent", 1, original.digest);
  assert.deepEqual(stale.reasons, [
    "Review identity changed. Renew checks and decisions.",
  ]);
});
