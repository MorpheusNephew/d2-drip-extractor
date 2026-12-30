import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { decode, type Item } from "@/lib/fashion/outfit";
import { loadOwnedCosmetics } from "./cosmetics";
import { outfitCatalog, resolveOutfit } from "./outfit";
import { buildPreview, ownedCandidates } from "./preview";
import { syntheticBungie } from "./synthetic-guardian";

async function fixture(t: TestContext) {
  t.mock.method(globalThis, "fetch", syntheticBungie());
  const data = await loadOwnedCosmetics({
    accessToken: "test",
    membershipType: 1,
    destinyMembershipId: "test",
  });
  const [alpha, beta] = data.characterArmorDrip;
  const [helmet] = alpha.armorSlots;
  const [exotic] = beta.armorSlots;
  const [exclusive] = data.armorSpecificOrnamentsByClass.hunter;
  exclusive.slot = "gauntlets";
  exclusive.appliesToItemHashes = [11];
  data.universalOrnamentsByClass.hunter.push({
    ...data.universalOrnamentsByClass.hunter[0],
    itemHash: 26,
  });
  data.shaders.push({ ...data.shaders[0], itemHash: 27 });
  helmet.availableUniversalOrnaments.push(21, 22, 23, 26);
  helmet.availableArmorSpecificOrnaments.push(24);
  alpha.armorSlots = [
    { ...exotic, slot: "gauntlets", availableUniversalOrnaments: [20] },
    helmet,
    ...(["chest", "legs", "classItem"] as const).map((slot, i) => ({
      ...helmet,
      slot,
      baseItemHash: 12 + i,
      availableUniversalOrnaments: [],
    })),
  ];
  const item = (id: number, kind: Item["kind"], slot: number): Item => ({
    id,
    kind,
    slot,
    guardian: 1,
    tier: 5,
    exotic: id === 11,
    name: "Synthetic",
    icon: "",
    source: "",
  });
  const catalog = {
    version: "test",
    items: [
      ...[10, 11, 12, 13, 14].map((hash, slot) => item(hash, "armor", slot)),
      item(20, "ornament", 0),
      item(26, "ornament", 0),
      item(24, "ornament", 1),
      item(25, "shader", -1),
      item(27, "shader", -1),
    ],
  };
  const choices = alpha.armorSlots.map(({ slot }, index) => ({
    slot,
    ornament: index < 2 ? index : -1,
    shader: index === 1 ? 1 : -1,
  }));
  return {
    data,
    characterId: alpha.characterId,
    origin: "http://localhost:3051",
    catalog,
    choices,
  };
}

test("duplicate display names retain identity from provider indexes through Atelier", async (t) => {
  const input = await fixture(t);
  const { data, characterId, choices, catalog } = input;
  const candidates = ownedCandidates(data, characterId);
  assert.deepEqual(
    candidates.slots[1].ornaments.map((item) => item.itemHash),
    [20, 26],
  );
  assert.deepEqual(
    candidates.slots[0].ornaments.map((item) => item.itemHash),
    [24],
  );
  const providerCatalog = outfitCatalog(
    data,
    data.characterArmorDrip[0],
    "Hunter",
  );
  const resolved = resolveOutfit(providerCatalog, {
    name: "Private",
    concept: "Private",
    pieces: choices,
  });
  const preview = buildPreview({
    ...input,
    locks: { gauntlets: 11 },
    choices: resolved.choices,
  });
  assert.match(preview.bodyNote, /default/);
  const expected = {
    guardian: 1,
    female: false,
    pieces: [
      { base: 10, ornament: 26, shader: 27 },
      { base: 11, ornament: 24, shader: 0 },
      ...[12, 13, 14].map((base) => ({ base, ornament: 0, shader: 0 })),
    ],
  };
  assert.equal(
    preview.url,
    input.origin + "/fashion#" + encodeURIComponent(JSON.stringify(expected)),
  );
  assert.deepEqual(
    decode(
      decodeURIComponent(new URL(preview.url).hash.slice(1)),
      new Map(catalog.items.map((item) => [item.id, item])),
    ),
    expected,
  );
  const explicit = buildPreview({ ...input, female: true });
  assert.equal(explicit.recipe.female, true);
  assert.equal(explicit.bodyNote, "");
});

test("unavailable locks, incomplete equipment and invalid or unowned choices fail closed", async (t) => {
  const input = await fixture(t);
  assert.throws(
    () => buildPreview({ ...input, locks: { gauntlets: 10 } }),
    /Locked/,
  );
  assert.throws(
    () => buildPreview({ ...input, characterId: "empty" }),
    /helmet/,
  );
  assert.throws(
    () => buildPreview({ ...input, origin: "https://example.org/?key=test" }),
    /origin/,
  );
  for (const change of [
    { slot: "helmet" },
    { ornament: 1 },
    { shader: 2 },
    { shader: "Snow" },
    { shader: -2 },
    { ornament: 0.5 },
  ]) {
    const choices = [...input.choices];
    assert.throws(() =>
      buildPreview({
        ...input,
        choices: [{ ...choices[0], ...change }, ...choices.slice(1)],
      }),
    );
  }
  input.data.armorSpecificOrnamentsByClass.hunter[0].appliesToItemHashes = [10];
  assert.throws(() => buildPreview(input), /Invalid cosmetic/);
});

test("reject stale, ambiguous and unsupported hashes without falling back", async (t) => {
  const input = await fixture(t);
  const items = input.catalog.items;
  items.push(items[0]);
  assert.throws(() => buildPreview(input), /Ambiguous/);
  items.pop();
  items.pop();
  assert.throws(() => buildPreview(input), /Refresh the catalog/);
  input.data.shaders[1].itemHash = -1;
  assert.throws(() => buildPreview(input), /Unsupported cosmetic/);
});
