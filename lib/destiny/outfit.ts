import type { ArmorSlot, CharacterArmorDrip, DripResponse } from "@/types/drip";

export type OutfitCatalog = {
  guardian: string;
  slots: { slot: ArmorSlot; armor: string; ornaments: string[] }[];
  shaders: string[];
};

export type Choice = { slot: ArmorSlot; ornament: number; shader: number };

export type Outfit = {
  choices: Choice[];
  name: string;
  concept: string;
  pieces: {
    slot: ArmorSlot;
    armor: string;
    ornament: string | null;
    shader: string | null;
  }[];
};

// Keep the same order for provider indexes and local hash lookup. Two items
// can share a display name without sharing a model or texture.
export function cosmeticChoices(
  data: DripResponse,
  character: CharacterArmorDrip,
) {
  const owned = new Map(
    [
      ...Object.values(data.universalOrnamentsByClass).flat(),
      ...Object.values(data.armorSpecificOrnamentsByClass).flat(),
    ].map((item) => [item.itemHash, item]),
  );
  const shaders = Array.from(
    new Map(data.shaders.map((item) => [item.itemHash, item])).values(),
  );
  const slots = character.armorSlots
    .filter((item) => item.slot !== "unknown")
    .map((item) => {
      const universal = new Set(item.availableUniversalOrnaments);
      const specific = new Set(item.availableArmorSpecificOrnaments);
      const ornaments = [...new Set([...universal, ...specific])].flatMap(
        (hash) => {
          const ornament = owned.get(hash);
          if (
            !ornament ||
            (ornament.classType !== character.classType &&
              ornament.classType !== 3)
          ) {
            return [];
          }
          if (ornament.isUniversal) {
            if (
              !universal.has(hash) ||
              item.isExotic ||
              item.tierType !== 5 ||
              ornament.slot !== item.slot
            ) {
              return [];
            }
          } else if (
            !specific.has(hash) ||
            (ornament.slot !== item.slot && ornament.slot !== "unknown") ||
            !ornament.appliesToItemHashes.includes(item.baseItemHash)
          ) {
            return [];
          }
          return [{ name: ornament.name, itemHash: hash }];
        },
      );
      return {
        slot: item.slot,
        armor: item.baseItemName,
        base: item.baseItemHash,
        ornaments,
      };
    });
  return {
    slots,
    shaders: shaders.map(({ name, itemHash }) => ({ name, itemHash })),
  };
}

export function outfitCatalog(
  data: DripResponse,
  character: CharacterArmorDrip,
  guardian: string,
): OutfitCatalog {
  const { slots, shaders } = cosmeticChoices(data, character);
  return {
    guardian,
    shaders: shaders.map((item) => item.name),
    slots: slots.map(({ slot, armor, ornaments }) => ({
      slot,
      armor,
      ornaments: ornaments.map((item) => item.name),
    })),
  };
}

export function pick<T>(items: T[], index: unknown) {
  if (index === -1) {
    return null;
  }
  if (typeof index !== "number" || !Number.isInteger(index) || !items[index]) {
    throw new Error(
      "Invalid cosmetic selection. Choose a supplied index or -1 for original.",
    );
  }
  return items[index];
}

// The model can select indexes. Only the collection supplies displayed item names.
export function resolveOutfit(catalog: OutfitCatalog, result: unknown): Outfit {
  if (
    !result ||
    typeof result !== "object" ||
    !("name" in result) ||
    !("concept" in result) ||
    typeof result.name !== "string" ||
    typeof result.concept !== "string" ||
    !("pieces" in result) ||
    !Array.isArray(result.pieces) ||
    result.pieces.length !== catalog.slots.length
  ) {
    throw new Error("Incomplete outfit");
  }
  const { name, concept, pieces } = result;
  return {
    name,
    concept,
    pieces: catalog.slots.map(({ slot, armor, ornaments }, index) => {
      const choice = pieces[index];
      if (choice?.slot !== slot) {
        throw new Error("Unexpected slot");
      }
      return {
        slot,
        armor,
        ornament: pick(ornaments, choice.ornament),
        shader: pick(catalog.shaders, choice.shader),
      };
    }),
    choices: pieces.map(({ slot, ornament, shader }) => ({
      slot,
      ornament,
      shader,
    })),
  };
}
