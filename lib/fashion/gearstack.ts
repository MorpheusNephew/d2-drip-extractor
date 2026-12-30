import { decode } from "fast-png";
import type { Plate } from "./tgx";

// Alpha stores material data. A 2D canvas premultiplies RGB by alpha,
// destroying occlusion, gloss and emission on undyed surfaces.
export function gearstack(info: Plate, files: Map<string, ArrayBuffer>) {
  const [width, height] = info.plate_size;
  const data = new Uint8Array(width * height * 4);
  for (const p of info.texture_placements) {
    const bytes = files.get(p.texture_tag_name);
    if (!bytes) {
      throw Error("Missing gearstack texture");
    }
    const tile = decode(bytes);
    if (tile.depth !== 8 || tile.channels !== 4) {
      throw Error("Unsupported gearstack format");
    }
    const {
      position_x: left,
      position_y: top,
      texture_size_x: w,
      texture_size_y: h,
    } = p;
    if (left < 0 || top < 0 || left + w > width || top + h > height) {
      throw Error("Invalid gearstack placement");
    }
    for (let y = 0; y < h; y++) {
      const row = Math.floor((y * tile.height) / h) * tile.width;
      const start = ((top + y) * width + left) * 4;
      if (w === tile.width) {
        data.set(tile.data.subarray(row * 4, (row + w) * 4), start);
        continue;
      }
      for (let x = 0; x < w; x++) {
        const at = (row + Math.floor((x * tile.width) / w)) * 4;
        for (let c = 0; c < 4; c++) {
          data[start + x * 4 + c] = tile.data[at + c];
        }
      }
    }
  }
  return { width, height, data };
}
