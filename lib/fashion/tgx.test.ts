import { test } from "node:test";
import assert from "node:assert/strict";
import { triangles, unpack } from "./tgx";
test("TGXM directory offsets are bounded before slicing files", () => {
  const bytes = new ArrayBuffer(547),
    v = new DataView(bytes);
  assert.throws(() => unpack(bytes));
  v.setUint32(0, 0x4d584754, true);
  v.setUint32(8, 272, true);
  v.setUint32(12, 1, true);
  v.setUint8(272, 97);
  v.setBigUint64(528, BigInt(544), true);
  v.setBigUint64(536, BigInt(3), true);
  assert.equal(unpack(bytes).get("a")?.byteLength, 3);
  v.setBigUint64(536, BigInt(5), true);
  assert.throws(() => unpack(bytes));
});
test("strip winding alternates and resets after restart", () => {
  const p = {
    start_index: 0,
    index_count: 8,
    primitive_type: 5,
    gear_dye_change_color_index: 0,
    lod_category: { value: 0 },
    flags: 0,
  };
  assert.deepEqual(
    triangles(new Uint16Array([0, 1, 2, 3, 65535, 4, 5, 6]), p),
    [0, 1, 2, 2, 1, 3, 4, 5, 6],
  );
  assert.throws(() => triangles(new Uint16Array(4), p));
});
