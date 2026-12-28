import assert from "node:assert/strict";
import test from "node:test";
import { loadOwnedCosmetics } from "./cosmetics";

test("only unlocked, compatible ornaments reach the export", async (t) => {
  const ornament = (name: string, classType = 1) => ({
    plug: {},
    classType,
    itemTypeDisplayName: "Helmet Ornament",
    displayProperties: { name, description: "Eligible Legendary armor" },
  });
  const helmet = {
    itemType: 2,
    itemTypeDisplayName: "Helmet",
    classType: 1,
    inventory: { tierType: 5 },
    displayProperties: { name: "Scout" },
  };
  const items = {
    10: helmet,
    11: {
      ...helmet,
      inventory: { tierType: 6 },
      sockets: {
        socketEntries: [{ reusablePlugItems: [{ plugItemHash: 24 }] }],
      },
    },
    20: ornament("Owned"),
    21: ornament("Wishlist"),
    22: ornament("Titan", 0),
    23: { ...ornament("Boots"), itemTypeDisplayName: "Legs Ornament" },
    24: { ...ornament("Exclusive"), displayProperties: { name: "Exclusive" } },
    25: {
      plug: {},
      itemTypeDisplayName: "Shader",
      displayProperties: { name: "Snow" },
    },
  };
  const hashes = [20, 21, 22, 23, 24, 25, 26];
  const profile = {
    profileCollectibles: {
      data: {
        collectibles: Object.fromEntries(
          hashes.map((h) => [h, { state: h === 21 ? 1 : 0 }]),
        ),
      },
    },
    characters: {
      data: {
        alpha: { classType: 1 },
        beta: { classType: 1 },
        empty: { classType: 1 },
      },
    },
    characterEquipment: {
      data: {
        alpha: { items: [{ itemHash: 10 }, { itemHash: 999 }] },
        beta: { items: [{ itemHash: 11 }] },
      },
    },
  };
  const definitions: Record<string, unknown> = {
    "/items": items,
    "/plugs": {},
    "/collectibles": Object.fromEntries(
      hashes.map((h) => [h, { itemHash: h }]),
    ),
    "/Platform/Destiny2/Manifest": {
      Response: {
        jsonWorldComponentContentPaths: {
          en: {
            DestinyInventoryItemDefinition: "/items",
            DestinyCollectibleDefinition: "/collectibles",
            DestinyPlugSetDefinition: "/plugs",
          },
        },
      },
    },
    "/Platform/Destiny2/1/Profile/test/": { Response: profile },
  };
  t.mock.method(globalThis, "fetch", async (url: string) =>
    Response.json(definitions[new URL(url).pathname]),
  );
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
});
