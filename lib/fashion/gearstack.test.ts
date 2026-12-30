import { test } from "node:test";
import assert from "node:assert/strict";
import { encode } from "fast-png";
import { gearstack } from "./gearstack";
import type { Plate } from "./tgx";

test("transparent gearstack texels preserve occlusion, gloss and emission at the atlas offset", () => {
  const data = new Uint8Array([250, 88, 32, 0, 233, 54, 140, 1]);
  const raw = encode({ width: 2, height: 1, data, channels: 4, depth: 8 });
  const files = new Map([["mask", new Uint8Array(raw).buffer]]);
  const placement = {
    position_x: 1,
    position_y: 1,
    texture_size_x: 2,
    texture_size_y: 1,
    texture_tag_name: "mask",
  };
  const plate: Plate = { plate_size: [3, 2], texture_placements: [placement] };
  assert.deepEqual(gearstack(plate, files).data.slice(16), data);
  assert.throws(() => gearstack(plate, new Map()), /Missing/);
  assert.throws(
    () => gearstack({ ...plate, plate_size: [2, 2] }, files),
    /placement/,
  );
});
