import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { loadOwnedCosmetics } from "./cosmetics";
import { syntheticBungie } from "./synthetic-guardian";

async function collection(t: TestContext) {
  const bungie = syntheticBungie();
  t.mock.method(globalThis, "fetch", async (url: string) => {
    const response = await bungie(url);
    const path = new URL(url).pathname;
    if (path === "/items") {
      const items = await response.json();
      items[20].inventory = { tierType: 5 };
      items[24].inventory = { tierType: 6 };
      // This generic ornament has a known armor socket on the exotic.
      items[24].itemTypeDisplayName = "Ornament";
      items[26] = {
        plug: {},
        itemTypeDisplayName: "Weapon Ornament",
        displayProperties: { name: "Weapon finish" },
      };
      return Response.json(items);
    }
    if (path === "/collectibles") {
      const definitions = await response.json();
      return Response.json({
        ...definitions,
        30: { itemHash: 10 },
        31: { itemHash: 11 },
      });
    }
    if (path.endsWith("/Profile/test/")) {
      const profile = await response.json();
      const owned = profile.Response.profileCollectibles.data.collectibles;
      owned[30] = { state: 0 };
      owned[31] = { state: 0 };
      return Response.json(profile);
    }
    return response;
  });

  return loadOwnedCosmetics({
    accessToken: "test",
    membershipType: 1,
    destinyMembershipId: "test",
  });
}

const hash = (item: { itemHash: number }) => item.itemHash;

test("tiered ornament plugs do not inflate the armor counts", async (t) => {
  const data = await collection(t);
  const armor = Object.values(data.ownedArmorByClass).flat();
  assert.deepEqual(armor.map(hash), [10, 11]);
  assert.deepEqual(data.ownedExoticArmor.map(hash), [11]);
  assert.deepEqual(data.universalOrnamentsByClass.hunter.map(hash), [20, 23]);
  assert.deepEqual(data.wishlistUniversalOrnamentsByClass.hunter.map(hash), [21]);
});

test("weapon ornaments stay out of the armor-specific collection", async (t) => {
  const data = await collection(t);
  const exclusive = Object.values(data.armorSpecificOrnamentsByClass).flat();
  assert.deepEqual(exclusive.map(hash), [24]);
  const exotic = data.characterArmorDrip[1].armorSlots[0];
  assert.deepEqual(exotic.availableArmorSpecificOrnaments, [24]);
});
