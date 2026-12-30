import assert from "node:assert/strict";
import { test } from "node:test";
import { defaultDyes, resolveDetail, usesThinFilm } from "./dye";
test("projected dyes retain offsets and distinct secondary wear inputs", () => {
  const props = {
    detail_diffuse_transform: [0, 0, 0.2, 0.1],
    detail_normal_transform: [0, 0, 0, 0],
    primary_worn_albedo_tint: [1, 0, 0, 1],
    secondary_worn_albedo_tint: [0, 1, 1, 1],
    secondary_wear_remap: [-1, 4, 0, 1],
  };
  const d = resolveDetail(props, "secondary");
  assert.equal(d.projected, true);
  assert.deepEqual(d.diffuse, [1, 1, 0.2, 0.1]);
  assert.deepEqual(d.normal, [1, 1, 0, 0]);
  assert.deepEqual(d.worn, [0, 1, 1, 1]);
  assert.deepEqual(d.remap, [-1, 4, 0, 1]);
});
test("ordinary materials keep authored tiling, including independent normal scales", () => {
  const d = resolveDetail(
    {
      detail_diffuse_transform: [4, 4, 0, 0],
      detail_normal_transform: [2, 3, 0, 0],
    },
    "primary",
  );
  assert.equal(d.projected, false);
  assert.deepEqual(d.diffuse, [4, 4, 0, 0]);
  assert.deepEqual(d.normal, [2, 3, 0, 0]);
  assert.equal(resolveDetail(undefined, "primary").projected, false);
});

import { slotAtlas } from "./dye";
import type { Plate } from "./tgx";
test("dye atlases retain empty UV space when the tile covers part of a plate", () => {
  const tile = (width: number, height: number): Plate => ({
    plate_size: [512, 512],
    texture_placements: [
      {
        texture_tag_name: "sample",
        position_x: 0,
        position_y: 0,
        texture_size_x: width,
        texture_size_y: height,
      },
    ],
  });
  const slots = tile(128, 48);
  assert.deepEqual(slotAtlas(slots, tile(512, 192)).plate_size, [128, 128]);
  assert.deepEqual(slotAtlas(slots, tile(128, 48)).plate_size, [512, 512]);
  assert.deepEqual(slotAtlas(slots, tile(0, 0)), slots);
});

test("Nothing Given limits thin film to projected shader layers with detail", () => {
  const shader = 1694958158;
  assert.equal(usesThinFilm(shader, true, true), true);
  assert.equal(usesThinFilm(undefined, true, true), false);
  assert.equal(usesThinFilm(123, true, true), false);
  assert.equal(usesThinFilm(shader, false, true), false);
  assert.equal(usesThinFilm(shader, true, false), false);
});

test("manifest separates default cloth and leather sharing a model slot", () => {
  const dyes = [102, 101, 103].map((investment_hash) => ({
    slot_type_index: 2,
    investment_hash,
    material_properties: {},
  }));
  const resolved = defaultDyes(dyes, [null, 101, 102]);
  assert.deepEqual(
    resolved.map((d) => d.slot_type_index),
    [2, 1, 2],
  );
  assert.deepEqual(defaultDyes(dyes), dyes);
  assert.equal(dyes[1].slot_type_index, 2);
});
