import test from "node:test";
import assert from "node:assert/strict";
import { readSnapshot, refresh, revoke } from "./snapshots";
import type { DripResponse } from "@/types/drip";

test("export keys isolate accounts, rotate, expire and revoke", async (t) => {
  const a = { shaders: [] } as unknown as DripResponse;
  const b = { characterArmorDrip: [] } as unknown as DripResponse;
  const first = await refresh("A", async () => a);
  assert.ok(first);
  const second = await refresh("B", async () => b);
  assert.ok(second);
  const read = (key: string) => readSnapshot("Bearer " + key);
  assert.equal(readSnapshot(null), null);
  assert.equal(read("invalid"), null);
  assert.equal(read(first.key), a);
  const next = await refresh("A", async () => a);
  assert.ok(next);
  assert.equal(read(first.key), null);
  revoke("A");
  assert.equal(read(next.key), null);
  assert.equal(read(second.key), b);
  t.mock.method(Date, "now", () => second.expiresAt);
  assert.equal(read(second.key), null);
  revoke("B");
});

test("a delayed load cannot undo revocation or overwrite a newer grant", async () => {
  const data = { shaders: [] } as unknown as DripResponse;
  let finish!: (data: DripResponse) => void;
  const delayed = () =>
    new Promise<DripResponse>((resolve) => {
      finish = resolve;
    });
  const initial = await refresh("A", async () => data);
  assert.ok(initial);
  const cancelled = refresh("A", delayed);
  revoke("A");
  finish(data);
  assert.equal(await cancelled, null);
  assert.equal(readSnapshot("Bearer " + initial.key), null);

  const older = refresh("A", delayed);
  const newer = await refresh("A", async () => data);
  assert.ok(newer);
  finish(data);
  assert.equal(await older, null);
  await assert.rejects(
    refresh("A", async () => {
      throw new Error("offline");
    }),
  );
  assert.equal(readSnapshot("Bearer " + newer.key), data);
  revoke("A");
});
