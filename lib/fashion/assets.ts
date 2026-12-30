import { defaultDyes, slotAtlas } from "./dye";
import { gearstack } from "./gearstack";
import { unpack, parseJSON } from "./tgx";
import type { Metadata, Plate } from "./tgx";
interface SetIndices {
  geometry: number[];
  textures: number[];
}
interface Asset {
  gear: string;
  channels: number[];
  defaultSlots?: (number | null)[];
  content: {
    male_index_set?: SetIndices;
    female_index_set?: SetIndices;
    geometry: string[];
    textures: string[];
  };
}
export interface Dye {
  shaderId?: number;
  textures?: { diffuse?: { name: string }; normal?: { name: string } };
  detail?: HTMLCanvasElement;
  detailNormal?: HTMLCanvasElement;
  slot_type_index: number;
  investment_hash: number;
  material_properties: Record<string, number[]>;
}
interface Gear {
  default_dyes: Dye[];
  locked_dyes: Dye[];
  custom_dyes: Dye[];
}
const pending = new Map<string, Promise<ArrayBuffer>>();
async function bytes(url: string) {
  const existing = pending.get(url);
  if (existing) {
    return existing;
  }
  const task = fetch(url, { signal: AbortSignal.timeout(30000) }).then(
    (response) => {
      if (!response.ok) {
        throw Error(
          response.status === 409
            ? "Manifest changed. Reload the page."
            : "Missing gear data (" + response.status + ")",
        );
      }
      return response.arrayBuffer();
    },
  );
  pending.set(url, task);
  try {
    return await task;
  } finally {
    pending.delete(url);
  }
}
function cdn(path: string) {
  if (!/^[\w./-]+$/.test(path) || path.includes("..")) {
    throw Error("Invalid asset path");
  }
  return bytes(
    "https://www.bungie.net/common/destiny2_content/geometry/" + path,
  );
}
async function descriptor(id: number, v: string) {
  const asset = parseJSON<Asset>(
    await bytes("/api/fashion?item=" + id + "&v=" + encodeURIComponent(v)),
  );
  const gear = parseJSON<Gear>(await cdn("gear/" + asset.gear));
  return { asset, gear };
}
async function readShader(id: number, v: string) {
  if (!id) {
    return [];
  }
  const { asset, gear } = await descriptor(id, v);
  const dyes = gear.custom_dyes.filter((d) =>
    asset.channels.includes(d.investment_hash),
  );
  if (!dyes.length) {
    throw Error("No armor channels for this shader");
  }
  // Detail maps are optional. Missing detail must not erase a valid base material.
  const names = new Set(
    dyes.flatMap((d) => [d.textures?.diffuse?.name, d.textures?.normal?.name]),
  );
  await Promise.allSettled(
    asset.content.textures.map(async (name) => {
      const files = unpack(await cdn("platform/mobile/textures/" + name));
      for (const [tag, raw] of files) {
        if (!names.has(tag)) {
          continue;
        }
        const image = await createImageBitmap(new Blob([raw]), {
          colorSpaceConversion: "none",
        });
        const canvas = document.createElement("canvas");
        canvas.width = image.width;
        canvas.height = image.height;
        canvas.getContext("2d")!.drawImage(image, 0, 0);
        image.close();
        for (const dye of dyes) {
          if (dye.textures?.diffuse?.name === tag) {
            dye.detail = canvas;
          }
          if (dye.textures?.normal?.name === tag) {
            dye.detailNormal = canvas;
          }
        }
      }
    }),
  );
  return dyes.map((dye) => ({ ...dye, shaderId: id }));
}
async function plate(info: Plate, files: Map<string, ArrayBuffer>) {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = info.plate_size;
  const ctx = canvas.getContext("2d")!;
  for (const p of info.texture_placements) {
    const raw = files.get(p.texture_tag_name);
    if (!raw) {
      throw Error("Missing " + p.texture_tag_name);
    }
    const bitmap = await createImageBitmap(new Blob([raw]), {
      colorSpaceConversion: "none",
    });
    ctx.drawImage(
      bitmap,
      p.position_x,
      p.position_y,
      p.texture_size_x,
      p.texture_size_y,
    );
    bitmap.close();
  }
  return canvas;
}
async function readArmor(id: number, female: boolean, v: string) {
  const {
    asset: { content: c, defaultSlots },
    gear,
  } = await descriptor(id, v);
  const set = female ? c.female_index_set : c.male_index_set;
  if (!set?.geometry.length) {
    throw Error("No mesh for this body");
  }
  const files = new Map<string, ArrayBuffer>();
  await Promise.all(
    set.textures.map(async (i) => {
      for (const [name, raw] of unpack(
        await cdn("platform/mobile/textures/" + c.textures[i]),
      )) {
        files.set(name, raw);
      }
    }),
  );
  const groups = await Promise.all(
    set.geometry.map(async (i) => {
      const data = unpack(
        await cdn("platform/mobile/geometry/" + c.geometry[i]),
      );
      const meta = parseJSON<Metadata>(data.get("render_metadata.js")!);
      if (!meta.texture_plates?.length) {
        // Shared glove and collar geometry contains both bodies and direct maps.
        const result = [];
        for (const model of meta.render_model.render_meshes) {
          for (const part of model.stage_part_list.slice(
            0,
            model.stage_part_offsets[1],
          )) {
            const tags = part.shader?.static_textures?.filter(
              (t) => !t.includes("detail"),
            );
            if (
              !tags ||
              part.external_identifier !== Number(female) ||
              part.lod_category.value !== 0
            ) {
              continue;
            }
            const names = [/_dif(fuse)?$/, /_(normal|norm)$/, /_mrc$/].map(
              (re) => tags.find((t) => re.test(t)),
            );
            if (!names.every((n) => n && files.has(n))) {
              continue;
            }
            const textures = await Promise.all(
              names.map(async (name) => {
                const image = await createImageBitmap(
                  new Blob([files.get(name!)!]),
                  { colorSpaceConversion: "none" },
                );
                const canvas = document.createElement("canvas");
                canvas.width = image.width;
                canvas.height = image.height;
                canvas.getContext("2d")!.drawImage(image, 0, 0);
                image.close();
                return canvas;
              }),
            );
            result.push({
              data,
              models: [
                {
                  ...model,
                  stage_part_offsets: [0, 1],
                  stage_part_list: [part],
                },
              ],
              textures,
              collar: names[0]!.includes("_collar_"),
              direct: true,
            });
          }
        }
        return result;
      }
      const plates = meta.texture_plates[0].plate_set;
      const textures = await Promise.all([
        plate(plates.diffuse, files),
        plate(plates.normal, files),
        gearstack(plates.gearstack, files),
        ...(plates.dyeslot?.texture_placements.length
          ? [plate(slotAtlas(plates.dyeslot, plates.normal), files)]
          : []),
      ]);
      return [
        {
          data,
          models: meta.render_model.render_meshes,
          textures,
          collar: false,
          direct: false,
        },
      ];
    }),
  );
  return {
    meshes: groups.flat(),
    gear: {
      ...gear,
      default_dyes: defaultDyes(gear.default_dyes ?? [], defaultSlots),
    },
  };
}

// Keep CPU data separate from each viewport's owned GPU resources.
function memo<T>(capacity: number) {
  const cache = new Map<string, Promise<T>>();
  return (key: string, load: () => Promise<T>) => {
    const cached = cache.get(key);
    const task = cached ?? load();
    cache.delete(key);
    cache.set(key, task);
    if (cache.size > capacity) {
      cache.delete(cache.keys().next().value!);
    }
    task.catch(() => {
      if (cache.get(key) === task) {
        cache.delete(key);
      }
    });
    return task;
  };
}
const models = memo<Awaited<ReturnType<typeof readArmor>>>(8);
const finishes = memo<Dye[]>(6);
export function armor(id: number, female: boolean, v: string) {
  return models([v, id, female].join("/"), () => readArmor(id, female, v));
}
export function shader(id: number, v: string) {
  return finishes(v + "/" + id, () => readShader(id, v));
}
