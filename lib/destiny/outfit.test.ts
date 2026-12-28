import { syntheticBungie } from "./synthetic-guardian";
import assert from "node:assert/strict";
import test from "node:test";
import { loadOwnedCosmetics } from "./cosmetics";
import { outfitCatalog, resolveOutfit } from "./outfit";

test("only unlocked, compatible ornaments reach the export and stylist", async (t) => {
  t.mock.method(globalThis, "fetch", syntheticBungie());
  const data = await loadOwnedCosmetics({
    accessToken: "test",
    membershipType: 1,
    destinyMembershipId: "test",
  });
  const [alpha, beta, empty] = data.characterArmorDrip;
  assert.deepEqual(alpha.armorSlots[0].availableUniversalOrnaments, [20]);
  assert.deepEqual(
    data.wishlistUniversalOrnamentsByClass.hunter.map((x) => x.itemHash),
    [21],
  );
  assert.deepEqual(beta.armorSlots[0].availableUniversalOrnaments, []);
  assert.deepEqual(beta.armorSlots[0].availableArmorSpecificOrnaments, [24]);
  assert.deepEqual(empty.armorSlots, []);
  alpha.armorSlots[0].availableUniversalOrnaments.push(21, 22, 23, 24);
  const catalog = outfitCatalog(data, alpha, "Hunter");
  assert.deepEqual(catalog.slots[0].ornaments, ["Owned"]);
  assert.deepEqual(outfitCatalog(data, beta, "Hunter").slots[0].ornaments, [
    "Exclusive",
  ]);
  const look = {
    name: "Frost",
    concept: "Winter",
    pieces: [{ slot: "helmet", ornament: 0, shader: 0 }],
  };
  assert.deepEqual(resolveOutfit(catalog, look).pieces, [
    { slot: "helmet", armor: "Scout", ornament: "Owned", shader: "Snow" },
  ]);
  for (const change of [
    { slot: "legs" },
    { ornament: 1 },
    { shader: 1 },
    { shader: "Snow" },
  ]) {
    assert.throws(() =>
      resolveOutfit(catalog, {
        ...look,
        pieces: [{ ...look.pieces[0], ...change }],
      }),
    );
  }
  assert.throws(() => resolveOutfit(catalog, { ...look, pieces: [] }));
});
