const decoder = new TextDecoder();
export function unpack(buffer: ArrayBuffer) {
  const view = new DataView(buffer);
  if (view.byteLength < 272 || view.getUint32(0, true) !== 0x4d584754) {
    throw Error("Invalid TGXM header");
  }
  const offset = view.getUint32(8, true),
    count = view.getUint32(12, true);
  if (offset < 272 || offset + count * 272 > buffer.byteLength) {
    throw Error("Invalid TGXM directory");
  }
  const files = new Map<string, ArrayBuffer>();
  for (let i = 0; i < count; i++) {
    const at = offset + i * 272;
    const name = decoder.decode(buffer.slice(at, at + 256)).split("\0")[0];
    const start = Number(view.getBigUint64(at + 256, true)),
      size = Number(view.getBigUint64(at + 264, true));
    if (start + size > buffer.byteLength || start < offset + count * 272) {
      throw Error("Invalid TGXM entry");
    }
    files.set(name, buffer.slice(start, start + size));
  }
  return files;
}
interface Part {
  external_identifier?: number;
  shader?: { static_textures?: string[] };
  start_index: number;
  index_count: number;
  primitive_type: number;
  gear_dye_change_color_index: number;
  lod_category: { value: number };
  flags: number;
}
interface Stream {
  file_name: string;
  stride_byte_size: number;
}
export interface Model {
  vertex_buffers: Stream[];
  index_buffer: { file_name: string; value_byte_size: number };
  texcoord_scale: number[];
  texcoord_offset: number[];
  stage_part_list: Part[];
  stage_part_offsets: number[];
  stage_part_vertex_stream_layout_definitions: {
    formats: {
      elements: {
        type: string;
        semantic: string;
        semantic_index: number;
        size: number;
        normalized: boolean;
      }[];
    }[];
  }[];
}
export interface Plate {
  plate_size: [number, number];
  texture_placements: {
    texture_tag_name: string;
    texture_size_x: number;
    texture_size_y: number;
    position_x: number;
    position_y: number;
  }[];
}
export interface Metadata {
  render_model: { render_meshes: Model[] };
  texture_plates: { plate_set: Record<string, Plate> }[];
}
export function parseJSON<T>(data: ArrayBuffer): T {
  return JSON.parse(decoder.decode(data).replace(/\0+$/, ""));
}
export function triangles(indices: Uint16Array | Uint32Array, part: Part) {
  const strip = part.primitive_type === 5;
  if (!strip && part.primitive_type !== 3) {
    throw Error("Unsupported topology");
  }
  const result: number[] = [];
  const end = part.start_index + part.index_count;
  if (end > indices.length) {
    throw Error("Invalid index range");
  }
  let origin = part.start_index;
  for (let i = origin; i + 2 < end; i += strip ? 1 : 3) {
    const a = indices[i],
      b = indices[i + 1],
      c = indices[i + 2];
    if (strip && c === (indices.BYTES_PER_ELEMENT === 2 ? 65535 : 4294967295)) {
      origin = i + 3;
      i += 2;
      continue;
    }
    if (a === b || b === c || a === c) {
      continue;
    }
    if (strip && (i - origin) % 2) {
      result.push(b, a, c);
    } else {
      result.push(a, b, c);
    }
  }
  return result;
}
export function readModel(model: Model, files: Map<string, ArrayBuffer>) {
  const packed: number[] = [];
  const attrs: Record<string, number[]> = {};
  const formats = model.stage_part_vertex_stream_layout_definitions[0].formats;
  for (const [i, stream] of model.vertex_buffers.entries()) {
    const data = new DataView(files.get(stream.file_name)!);
    const stride = stream.stride_byte_size;
    if (!stride || data.byteLength % stride) {
      throw Error("Invalid vertex stream");
    }
    let offset = 0;
    for (const element of formats[i].elements) {
      const name = element.semantic.replace("_tfx_vb_semantic_", "");
      const start = offset;
      offset += element.size;
      if (
        element.semantic_index ||
        !["position", "normal", "texcoord"].includes(name)
      ) {
        continue;
      }
      const values: number[] = [];
      const type = element.type.split("_").pop()!;
      for (let p = start; p < data.byteLength; p += stride) {
        // Mobile skin streams pack the material selector into the low bits of normal.w.
        if (name === "normal" && type === "short4") {
          const w = data.getUint16(p + 6, true);
          packed.push(w & 0x8000 ? w & 7 : -1);
        }
        for (let axis = 0; axis < (name === "texcoord" ? 2 : 3); axis++) {
          let value: number;
          if (type.startsWith("float")) {
            value = data.getFloat32(p + axis * 4, true);
          } else if (type.startsWith("short")) {
            value =
              data.getInt16(p + axis * 2, true) /
              (element.normalized ? 32767 : 1);
          } else if (type.startsWith("byte")) {
            value = data.getInt8(p + axis) / 127;
          } else {
            throw Error("Unsupported vertex layout " + type);
          }
          values.push(
            name === "texcoord"
              ? value * model.texcoord_scale[axis] + model.texcoord_offset[axis]
              : value,
          );
        }
      }
      attrs[name] = values;
    }
  }
  if (
    !attrs.position?.length ||
    attrs.position.length !== attrs.normal?.length ||
    attrs.texcoord?.length * 3 !== attrs.position.length * 2
  ) {
    throw Error("Missing mesh attributes");
  }
  const buffer = files.get(model.index_buffer.file_name)!;
  const indices =
    model.index_buffer.value_byte_size === 4
      ? new Uint32Array(buffer)
      : new Uint16Array(buffer);
  const parts = model.stage_part_list
    .slice(0, model.stage_part_offsets[1])
    .filter((p) => [0, 1, 2, 3].includes(p.lod_category.value))
    .flatMap((p) => {
      const grouped = new Map<number, number[]>();
      const indicesForPart = triangles(indices, p);
      for (let i = 0; i < indicesForPart.length; i += 3) {
        const a = indicesForPart[i],
          b = indicesForPart[i + 1],
          c = indicesForPart[i + 2];
        const channel = packed[a];
        const dye =
          channel >= 0 &&
          channel < 6 &&
          channel === packed[b] &&
          channel === packed[c]
            ? channel
            : p.gear_dye_change_color_index;
        if (!grouped.has(dye)) {
          grouped.set(dye, []);
        }
        grouped.get(dye)!.push(a, b, c);
      }
      return Array.from(grouped, ([dye, indices]) => ({ dye, indices }));
    });
  return { attrs, parts };
}
