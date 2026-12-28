import type { ArmorSlot, CharacterArmorDrip, DripResponse } from "@/types/drip";

export type OutfitCatalog = {
  guardian: string;
  slots: { slot: ArmorSlot; armor: string; ornaments: string[] }[];
  shaders: string[];
};

export type Outfit = {
  name: string;
  concept: string;
  pieces: {
    slot: ArmorSlot;
    armor: string;
    ornament: string | null;
    shader: string | null;
  }[];
};

export function outfitCatalog(
  data: DripResponse,
  character: CharacterArmorDrip,
  guardian: string,
): OutfitCatalog {
  const owned = new Map(
    [
      ...Object.values(data.universalOrnamentsByClass).flat(),
      ...Object.values(data.armorSpecificOrnamentsByClass).flat(),
    ].map((item) => [item.itemHash, item]),
  );
  return {
    guardian,
    shaders: [...new Set(data.shaders.map((item) => item.name))],
    slots: character.armorSlots
      .filter((item) => item.slot !== "unknown")
      .map((item) => {
        const hashes = [
          ...item.availableUniversalOrnaments,
          ...item.availableArmorSpecificOrnaments,
        ];
        const names = hashes.flatMap((hash) => {
          const ornament = owned.get(hash);
          if (!ornament) {
            return [];
          }
          if (ornament.isUniversal) {
            if (
              item.isExotic ||
              item.tierType !== 5 ||
              ornament.slot !== item.slot ||
              (ornament.classType !== character.classType &&
                ornament.classType !== 3)
            ) {
              return [];
            }
          } else if (
            !ornament.appliesToItemHashes.includes(item.baseItemHash)
          ) {
            return [];
          }
          return [ornament.name];
        });
        return {
          slot: item.slot,
          armor: item.baseItemName,
          ornaments: [...new Set(names)],
        };
      }),
  };
}

function pick(names: string[], index: unknown) {
  if (index === -1) {
    return null;
  }
  if (typeof index !== "number" || !Number.isInteger(index) || !names[index]) {
    throw new Error("Invalid cosmetic selection");
  }
  return names[index];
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
  };
}
