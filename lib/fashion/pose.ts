import { Matrix4, Vector3 } from "three";
import type { Model } from "./tgx";

// Mobile skin blocks are 32 bytes. Each four-byte pair holds two bone
// indices followed by their weights. Negative selectors use two pairs.
export function armWeights(selector: number, vertex: number, skin: Uint8Array) {
  const classify = (bone: number) =>
    bone === 15 || bone === 17
      ? 1
      : (bone >= 19 && bone <= 22) ||
          bone === 34 ||
          bone === 39 ||
          (bone >= 40 && bone <= 71)
        ? 2
        : 0;
  if (!Number.isInteger(selector)) {
    return [0, 0];
  }
  if (selector >= 0 && selector < 2048) {
    const joint = classify(selector);
    return [Number(joint === 1), Number(joint === 2)];
  }
  const size = selector < 0 ? 8 : 4;
  const offset =
    (Math.abs(selector) - 2048) * 32 + (vertex % (32 / size)) * size;
  if (offset < 0 || offset + size > skin.length) {
    return [0, 0];
  }
  const weights = [0, 0, 0];
  for (let i = offset; i < offset + size; i += 4) {
    weights[classify(skin[i])] += skin[i + 2];
    weights[classify(skin[i + 1])] += skin[i + 3];
  }
  if (weights[0] + weights[1] + weights[2] !== 255) {
    return [0, 0];
  }
  return [weights[1] / 255, weights[2] / 255];
}

// Rotate the forearm relative to the upper arm, without a wrist roll.
export function armTransforms(side: number, female: boolean, warlock = false) {
  const pivot = (point: Vector3, rotation: Matrix4) =>
    new Matrix4()
      .makeTranslation(point)
      .multiply(rotation)
      .multiply(new Matrix4().makeTranslation(point.clone().negate()));
  if (!warlock) {
    const shoulder = pivot(
      new Vector3(0, side * (female ? 0.18 : 0.2), female ? 1.45 : 1.5),
      new Matrix4().makeRotationX(-side * 0.19),
    );
    const elbow = pivot(
      new Vector3(0.035, 0, female ? 1.21 : 1.27),
      new Matrix4().makeRotationY(0.92),
    );
    return [shoulder, shoulder.clone().multiply(elbow)];
  }
  // The Warlock robe supplies the upper sleeve. In the reference profile
  // the elbow sits behind the shoulder and the wrist returns forward.
  // Keep most of the rotation at the shoulder to avoid pinching the cuff.
  const shoulder = pivot(
    new Vector3(-0.054, side * (female ? 0.19 : 0.225), 1.477),
    new Matrix4()
      .makeRotationX(-side * (female ? 0.276 : 0.212))
      .multiply(new Matrix4().makeRotationZ(-side * 0.39))
      .multiply(new Matrix4().makeRotationY(0.8)),
  );
  const elbow = pivot(
    new Vector3(0.068, side * 0.311, 1.273),
    new Matrix4()
      .makeRotationX(side * 0.16)
      .multiply(new Matrix4().makeRotationY(0.085)),
  );
  return [shoulder, shoulder.clone().multiply(elbow)];
}

// Approximate a relaxed stance in native gear coordinates before converting
// axes. Use identical pivots for all pieces so the cuffs follow the sleeves.
export function relaxArms(
  model: Model,
  files: Map<string, ArrayBuffer>,
  attrs: Record<string, number[]>,
  female: boolean,
  warlock: boolean,
) {
  const stream = model.vertex_buffers[0];
  const skin = files.get(
    stream.file_name.replace(
      /\.vertexbuffer\.tgx$/,
      ".singlepassskinbuffer.tgx",
    ),
  );
  const first =
    model.stage_part_vertex_stream_layout_definitions[0].formats[0].elements[0];
  if (
    !skin ||
    !stream.file_name.endsWith(".vertexbuffer.tgx") ||
    !first.type.endsWith("float4") ||
    !first.semantic.endsWith("_position")
  ) {
    return;
  }
  const weights = new Uint8Array(skin);
  const buffer = new DataView(files.get(stream.file_name)!);
  const arms = [-1, 1].map((side) => armTransforms(side, female, warlock));
  const base = new Vector3(),
    upper = new Vector3(),
    lower = new Vector3();
  for (let j = 0; j < attrs.position.length; j += 3) {
    const selector = buffer.getFloat32(
      (j / 3) * stream.stride_byte_size + 12,
      true,
    );
    const [a, b] = armWeights(selector, j / 3, weights);
    if (!a && !b) {
      continue;
    }
    const [shoulder, elbow] = arms[Number(attrs.position[j + 1] > 0)];
    for (const attribute of [attrs.position, attrs.normal]) {
      base.fromArray(attribute, j);
      upper.copy(base);
      lower.copy(base);
      if (attribute === attrs.position) {
        upper.applyMatrix4(shoulder);
        lower.applyMatrix4(elbow);
      } else {
        upper.transformDirection(shoulder);
        lower.transformDirection(elbow);
      }
      base
        .multiplyScalar(1 - a - b)
        .addScaledVector(upper, a)
        .addScaledVector(lower, b);
      if (attribute === attrs.normal) {
        base.normalize();
      }
      base.toArray(attribute, j);
    }
  }
}
