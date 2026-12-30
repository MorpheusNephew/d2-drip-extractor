import { test } from "node:test";
import assert from "node:assert/strict";
import { decode, equip, starter, importGuardian } from "./outfit";
import type { Item } from "./outfit";
const entries: Item[] = Array.from({ length: 5 }, (_, slot) => ({
  kind: "armor",
  guardian: 1,
  slot,
  id: slot + 1,
  name: "Frumious " + slot,
  tier: 5,
  icon: "",
  source: "",
  exotic: false,
}));
entries.push(
  { ...entries[0], id: 6, kind: "ornament" },
  { ...entries[0], id: 7, kind: "shader", slot: -1, guardian: 3 },
);
const items = new Map(entries.map((i) => [i.id, i]));
test("single, uniform and ornament edits preserve base pieces and history", () => {
  const initial = starter(entries);
  const one = equip(initial, 3, "shader", 7);
  const full = equip(equip(one, 0, "ornament", 6), 1, "shader", 7, true);
  assert.deepEqual(
    initial.pieces.map((p) => p.shader),
    [0, 0, 0, 0, 0],
  );
  assert.deepEqual(
    one.pieces.map((p) => p.shader),
    [0, 0, 0, 7, 0],
  );
  assert.deepEqual(
    full.pieces.map((p) => p.shader),
    [7, 7, 7, 7, 7],
  );
  assert.equal(full.pieces[0].base, 1);
  assert.equal(full.pieces[0].ornament, 6);
  assert.deepEqual(
    decode(JSON.stringify({ ...full, token: "discard" }), items),
    full,
  );
});
test("reject cross-slot ornaments, missing gear, invalid classes and malformed shared data", () => {
  const initial = starter(entries);
  for (const x of [
    {},
    { ...initial, guardian: 2 },
    equip(initial, 1, "ornament", 6),
    equip(initial, 0, "armor", 10),
    equip(initial, 0, "shader", 6),
  ]) {
    assert.throws(() => decode(JSON.stringify(x), items));
  }
});
test("equipment import selects matching socket plugs and requires complete armor", () => {
  const character = {
    guardian: 1,
    female: true,
    equipment: [1, 2, 3, 4, 5].map((hash) => ({ hash, plugs: [9, 7, 6] })),
  };
  const result = importGuardian(character, items);
  assert.deepEqual(result.pieces[0], { base: 1, ornament: 6, shader: 7 });
  assert.equal(result.pieces[1].ornament, 0);
  assert.throws(() => importGuardian({ ...character, equipment: [] }, items));
});
