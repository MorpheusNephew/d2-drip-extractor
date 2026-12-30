import { Vector3 } from "three";
import assert from "node:assert/strict";
import { test } from "node:test";
import { armTransforms, armWeights } from "./pose";

test("rigid joints distinguish upper arm, fingers and torso", () => {
  const skin = new Uint8Array();
  assert.deepEqual(armWeights(17, 0, skin), [1, 0]);
  assert.deepEqual(armWeights(55, 0, skin), [0, 1]);
  assert.deepEqual(armWeights(11, 0, skin), [0, 0]);
});

test("mobile skin addresses two and four influences in separate blocks", () => {
  const skin = new Uint8Array(64);
  skin.set([15, 19, 155, 100], 28);
  skin.set([17, 20, 80, 90, 11, 21, 45, 40], 40);
  assert.deepEqual(armWeights(2048, 7, skin), [155 / 255, 100 / 255]);
  assert.deepEqual(armWeights(-2049, 5, skin), [80 / 255, 130 / 255]);
  assert.deepEqual(armWeights(-2050, 5, skin), [0, 0]);
  assert.deepEqual(armWeights(2048, 0, skin), [0, 0]);
});

test("relaxed arms share the elbow and preserve bone lengths on both bodies", () => {
  for (const female of [false, true]) {
    for (const side of [-1, 1]) {
      const [upper, lower] = armTransforms(side, female);
      const shoulder = new Vector3(
        0,
        side * (female ? 0.18 : 0.2),
        female ? 1.45 : 1.5,
      );
      const elbow = new Vector3(0.035, side * 0.311, female ? 1.21 : 1.27);
      const wrist = new Vector3(0.281, side * 0.38, 1.141);
      const joint = elbow.clone().applyMatrix4(upper);
      const hand = wrist.clone().applyMatrix4(lower);
      assert.ok(joint.distanceTo(elbow.clone().applyMatrix4(lower)) < 1e-6);
      assert.ok(
        Math.abs(shoulder.distanceTo(joint) - shoulder.distanceTo(elbow)) <
          1e-6,
      );
      assert.ok(
        Math.abs(hand.distanceTo(joint) - wrist.distanceTo(elbow)) < 1e-6,
      );
      // Pin the earlier relaxed stance, including the lateral wrist position.
      const expected = female
        ? new Vector3(0.129135, side * 0.286217, 0.943302)
        : new Vector3(0.081399, side * 0.281601, 0.971204);
      assert.ok(hand.distanceTo(expected) < 1e-6);
    }
  }
});

test("Warlock sleeves bend back at the elbow and return forward at the wrist", () => {
  for (const female of [false, true]) {
    for (const side of [-1, 1]) {
      const [upper, lower] = armTransforms(side, female, true);
      const shoulder = new Vector3(
        -0.054,
        side * (female ? 0.19 : 0.225),
        1.477,
      );
      const elbow = new Vector3(0.068, side * 0.311, 1.273);
      const wrist = new Vector3(0.281, side * 0.38, 1.141);
      const joint = elbow.clone().applyMatrix4(upper);
      const hand = wrist.clone().applyMatrix4(lower);
      assert.ok(joint.distanceTo(elbow.clone().applyMatrix4(lower)) < 1e-6);
      assert.ok(joint.x < shoulder.x && joint.x < hand.x);
      assert.ok(shoulder.z > joint.z && joint.z > hand.z);
      assert.ok(Math.abs(hand.y - joint.y) < 0.035);
      assert.ok(
        Math.abs(hand.distanceTo(joint) - wrist.distanceTo(elbow)) < 1e-6,
      );
    }
  }
});
