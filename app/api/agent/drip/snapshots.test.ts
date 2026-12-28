import test from "node:test";
import assert from "node:assert/strict";
import { issue, readSnapshot, revoke } from "./snapshots";
import type { DripResponse } from "@/types/drip";

test("export keys isolate accounts, rotate, expire and revoke", (t) => {
  const a = { shaders: [] } as unknown as DripResponse;
  const b = { characterArmorDrip: [] } as unknown as DripResponse;
  const first = issue("A", a);
  const second = issue("B", b);
  const read = (key: string) => readSnapshot("Bearer " + key);
  assert.equal(readSnapshot(null), null);
  assert.equal(read("invalid"), null);
  assert.equal(read(first.key), a);
  const next = issue("A", a);
  assert.equal(read(first.key), null);
  revoke("A");
  assert.equal(read(next.key), null);
  assert.equal(read(second.key), b);
  t.mock.method(Date, "now", () => second.expiresAt);
  assert.equal(read(second.key), null);
  revoke("B");
});
