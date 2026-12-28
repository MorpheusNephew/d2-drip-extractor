import assert from "node:assert/strict";
import test from "node:test";
import { loadOwnedCosmetics } from "./cosmetics";
import { outfitCatalog } from "./outfit";
import { syntheticBungie } from "./synthetic-guardian";

for (const source of ["set only", "direct and set", "direct and missing set"]) {
  test(`armor-specific sockets resolve owned plugs from ${source}`, async (t) => {
    const bungie = syntheticBungie();
    const owned = { plugItemHash: 24 };
    const locked = { plugItemHash: 21 };
    t.mock.method(globalThis, "fetch", async (url: string) => {
      const path = new URL(url).pathname;
      if (path === "/plugs") {
        return Response.json({ 99: { reusablePlugItems: [owned, locked] } });
      }
      const response = await bungie(url);
      if (path !== "/items") {
        return response;
      }
      const items = await response.json();
      // Make the locked item armor-specific, so ownership must filter it out.
      items[21].displayProperties.description = "";
      items[11].sockets.socketEntries = [
        {
          reusablePlugItems: source === "set only" ? [] : [owned, locked],
          reusablePlugSetHash: source === "direct and missing set" ? 404 : 99,
        },
      ];
      return Response.json(items);
    });

    const data = await loadOwnedCosmetics({
      accessToken: "test",
      membershipType: 1,
      destinyMembershipId: "test",
    });
    const [alpha, beta] = data.characterArmorDrip;
    assert.deepEqual(beta.armorSlots[0].availableArmorSpecificOrnaments, [24]);
    assert.deepEqual(alpha.armorSlots[0].availableArmorSpecificOrnaments, []);
    const ornaments = data.armorSpecificOrnamentsByClass.hunter;
    assert.deepEqual(ornaments.map((item) => item.itemHash), [24]);
    assert.deepEqual(ornaments[0].appliesToItemHashes, [11]);
    const exotic = outfitCatalog(data, beta, "Hunter");
    const legendary = outfitCatalog(data, alpha, "Hunter");
    assert.deepEqual(exotic.slots[0].ornaments, ["Exclusive"]);
    assert.deepEqual(legendary.slots[0].ornaments, ["Owned"]);
  });
}
