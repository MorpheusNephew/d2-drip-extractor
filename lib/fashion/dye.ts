import type { Dye } from "./assets";

// A zero scale samples a single texel. The mobile data does not contain
// the game's procedural coordinates. Use a static UV projection instead.
function projection(source: number[] | undefined, fallback: number[]) {
  if (!source) {
    return fallback;
  }
  if (source[0] === 0 && source[1] === 0) {
    return [1, 1, source[2] ?? 0, source[3] ?? 0];
  }
  return source;
}

export function resolveDetail(
  props: Dye["material_properties"] | undefined,
  prefix: "primary" | "secondary",
) {
  const raw = props?.detail_diffuse_transform;
  const diffuse = projection(raw, [1, 1, 0, 0]);
  const normal = projection(props?.detail_normal_transform, diffuse);
  const worn = props?.[prefix + "_worn_albedo_tint"] ?? props?.worn_albedo_tint;
  const remap = props?.[prefix + "_wear_remap"] ?? props?.wear_remap;
  return {
    diffuse,
    normal,
    worn,
    remap,
    projected: raw?.[0] === 0 && raw[1] === 0,
  };
}

import type { Plate } from "./tgx";

// Some mobile manifests report normal-atlas dimensions for the dye
// atlas. Infer the actual scale from a corresponding placement when
// all tiles agree, preserving explicitly sized plates otherwise.
export function slotAtlas(slots: Plate, normal: Plate): Plate {
  const first = slots.texture_placements[0],
    reference = normal.texture_placements[0];
  if (
    !first ||
    !reference ||
    !reference.texture_size_x ||
    !reference.texture_size_y
  ) {
    return slots;
  }
  const sx = first.texture_size_x / reference.texture_size_x,
    sy = first.texture_size_y / reference.texture_size_y;
  const width = normal.plate_size[0] * sx,
    height = normal.plate_size[1] * sy;
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < 1 ||
    height < 1 ||
    width > slots.plate_size[0] ||
    height > slots.plate_size[1]
  ) {
    return slots;
  }
  if (
    !slots.texture_placements.every((tile, i) => {
      const n = normal.texture_placements[i];
      return (
        n &&
        tile.position_x === sx * n.position_x &&
        tile.position_y === sy * n.position_y &&
        tile.texture_size_x === sx * n.texture_size_x &&
        tile.texture_size_y === sy * n.texture_size_y
      );
    })
  ) {
    return slots;
  }
  return { ...slots, plate_size: [width, height] };
}

// Effect programs aren't included in mobile gear. Opt in only the observed
// shader, keeping unrelated projected dyes and locked finishes unchanged.
export function usesThinFilm(
  shader: number | undefined,
  projected: boolean,
  hasPattern: boolean,
) {
  const nothingGiven = 1694958158;
  return shader === nothingGiven && projected && hasPattern;
}

// Gear files can assign cloth and leather the same slot. The inventory
// definition identifies the intended channel by investment hash.
export function defaultDyes(dyes: Dye[], slots?: (number | null)[]) {
  return dyes.map((dye) => {
    const slot = slots?.indexOf(dye.investment_hash) ?? -1;
    return slot < 0 ? dye : { ...dye, slot_type_index: slot };
  });
}
