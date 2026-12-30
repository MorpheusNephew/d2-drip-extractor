import type { Piece } from "./renderer";
export const classes = ["Titan", "Hunter", "Warlock"];
export const slots = ["Helmet", "Gauntlets", "Chest", "Legs", "Class item"];
export type Kind = "armor" | "ornament" | "shader";
export interface Item {
  id: number;
  kind: Kind;
  guardian: number;
  slot: number;
  name: string;
  icon: string;
  tier: number;
  exotic: boolean;
  source: string;
  season?: string;
}
export interface Catalog {
  version: string;
  items: Item[];
}
export interface Outfit {
  guardian: number;
  female: boolean;
  pieces: Piece[];
}
export const sets = ["Noble Constant", "Frumious", "Ego Talon"];
export function starter(items: Item[], guardian = 1, female = false): Outfit {
  const pieces = slots.map((_, slot) => {
    const base = items.find(
      (i) =>
        i.guardian === guardian &&
        i.slot === slot &&
        i.kind === "armor" &&
        i.name.startsWith(sets[guardian]),
    );
    if (!base) {
      throw Error("Incomplete starter set. Refresh the catalog.");
    }
    return { base: base.id, ornament: 0, shader: 0 };
  });
  return { guardian, female, pieces };
}
export function matches(
  item: Item | undefined,
  kind: Kind,
  guardian: number,
  slot: number,
) {
  return (
    item?.kind === kind &&
    (kind === "shader" ||
      (item.slot === slot &&
        (item.guardian === guardian || item.guardian === 3)))
  );
}
export function decode(text: string, items: Map<number, Item>): Outfit {
  if (text.length > 4096) {
    throw Error("Recipe too large");
  }
  const x = JSON.parse(text);
  if (
    !x ||
    ![0, 1, 2].includes(x.guardian) ||
    typeof x.female !== "boolean" ||
    !Array.isArray(x.pieces) ||
    x.pieces.length !== 5
  ) {
    throw Error("Invalid outfit");
  }
  const pieces = x.pieces.map((p: Piece, i: number) => {
    if (
      !p ||
      !matches(items.get(p.base), "armor", x.guardian, i) ||
      (p.ornament !== 0 &&
        !matches(items.get(p.ornament), "ornament", x.guardian, i)) ||
      (p.shader !== 0 && !matches(items.get(p.shader), "shader", x.guardian, i))
    ) {
      throw Error("Unknown or incompatible item");
    }
    return { base: p.base, ornament: p.ornament, shader: p.shader };
  });
  return { guardian: x.guardian, female: x.female, pieces };
}
export function equip(
  look: Outfit,
  slot: number,
  kind: Kind,
  id: number,
  all = false,
): Outfit {
  return {
    ...look,
    pieces: look.pieces.map((piece, i) => {
      if (i !== slot && !(all && kind === "shader")) {
        return piece;
      }
      if (kind === "armor") {
        return { ...piece, base: id, ornament: 0 };
      }
      return { ...piece, [kind]: id };
    }),
  };
}
export interface Equipped {
  loadout?: number;
  guardian: number;
  female: boolean;
  equipment: { hash: number; plugs: number[] }[];
}
export function importGuardian(character: Equipped, items: Map<number, Item>) {
  const pieces = slots.map((_, i) => {
    const gear = character.equipment.find((e) =>
      matches(items.get(e.hash), "armor", character.guardian, i),
    );
    if (!gear) {
      throw Error(
        "This Guardian has unsupported armor. Try another character.",
      );
    }
    const plug = (kind: Kind) =>
      gear.plugs.find((id) =>
        matches(items.get(id), kind, character.guardian, i),
      ) ?? 0;
    return {
      base: gear.hash,
      ornament: plug("ornament"),
      shader: plug("shader"),
    };
  });
  return decode(
    JSON.stringify({ ...character, pieces, equipment: undefined }),
    items,
  );
}
