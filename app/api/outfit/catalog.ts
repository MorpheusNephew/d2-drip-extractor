import type { OutfitCatalog } from "@/lib/destiny/outfit";

function validNames(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= 2000 &&
    value.every(
      (name) =>
        typeof name === "string" && name.length > 0 && name.length <= 150,
    )
  );
}

export function validCatalog(value: unknown): value is OutfitCatalog {
  if (
    !value ||
    typeof value !== "object" ||
    !("guardian" in value) ||
    typeof value.guardian !== "string" ||
    !["Titan", "Hunter", "Warlock"].includes(value.guardian) ||
    !("shaders" in value) ||
    !validNames(value.shaders) ||
    !("slots" in value) ||
    !Array.isArray(value.slots)
  ) {
    return false;
  }
  return (
    value.slots.length > 0 &&
    value.slots.length <= 5 &&
    value.slots.every(
      (item) =>
        ["helmet", "gauntlets", "chest", "legs", "classItem"].includes(
          item?.slot,
        ) &&
        typeof item.armor === "string" &&
        item.armor.length <= 150 &&
        validNames(item.ornaments),
    )
  );
}
