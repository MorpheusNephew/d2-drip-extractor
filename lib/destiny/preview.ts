import { decode, type Catalog, type Item } from "@/lib/fashion/outfit";
import type { ArmorSlot, DripResponse } from "@/types/drip";
import { cosmeticChoices, pick } from "./outfit";

const order: ArmorSlot[] = [
  "helmet",
  "gauntlets",
  "chest",
  "legs",
  "classItem",
];
type Locks = Partial<Record<ArmorSlot, number>>;

function validHash(hash: number) {
  return Number.isInteger(hash) && hash > 0 && hash <= 0xffffffff;
}

// The export only lists available sockets for equipped bases. Reject any
// requested substitution instead of borrowing another item's ornament list.
export function ownedCandidates(
  data: DripResponse,
  characterId: string,
  locks: Locks = {},
) {
  const matches = data.characterArmorDrip.filter(
    (c) => c.characterId === characterId,
  );
  const [character] = matches;
  if (matches.length !== 1 || ![0, 1, 2].includes(character.classType)) {
    throw new Error("Select one known Guardian and refresh your collection.");
  }
  for (const slot of order) {
    const equipped = character.armorSlots.filter(
      (piece) => piece.slot === slot,
    );
    if (
      equipped.length !== 1 ||
      equipped[0].classType !== character.classType ||
      !validHash(equipped[0].baseItemHash)
    ) {
      throw new Error(
        `Equip one compatible ${slot} and refresh your collection.`,
      );
    }
  }
  const candidates = cosmeticChoices(data, character);
  if (candidates.slots.length !== order.length) {
    throw new Error("Unexpected armor slots. Refresh your collection.");
  }
  for (const [slot, hash] of Object.entries(locks)) {
    if (
      !candidates.slots.some(
        (piece) => piece.slot === slot && piece.base === hash,
      )
    ) {
      throw new Error(
        "Locked armor unavailable. Equip the requested item and refresh your collection.",
      );
    }
  }
  return { guardian: character.classType, ...candidates };
}

function selectedHash(items: { itemHash: number }[], index: unknown) {
  const item = pick(items, index);
  if (!item) {
    return 0;
  }
  if (!validHash(item.itemHash)) {
    throw new Error("Unsupported cosmetic hash. Refresh your collection.");
  }
  return item.itemHash;
}

export function buildPreview({
  data,
  characterId,
  locks,
  female,
  origin,
  catalog,
  choices,
}: {
  data: DripResponse;
  characterId: string;
  locks?: Locks;
  female?: boolean;
  origin: string;
  catalog: Catalog;
  choices: unknown;
}) {
  const url = new URL(origin);
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.href !== url.origin + "/"
  ) {
    throw new Error("Use only the app origin, including scheme and port.");
  }
  const { guardian, slots, shaders } = ownedCandidates(
    data,
    characterId,
    locks,
  );
  if (!Array.isArray(choices) || choices.length !== slots.length) {
    throw new Error(
      "Choose an ornament and shader or original finish for all five pieces.",
    );
  }
  const pieces = order.map((slot) => {
    const index = slots.findIndex((piece) => piece.slot === slot);
    const piece = slots[index];
    const choice = choices[index];
    if (choice?.slot !== slot) {
      throw new Error("Match the order of the supplied armor slots.");
    }
    return {
      base: piece.base,
      ornament: selectedHash(piece.ornaments, choice.ornament),
      shader: selectedHash(shaders, choice.shader),
    };
  });
  const ids = new Set(
    pieces.flatMap((piece) => [piece.base, piece.ornament, piece.shader]),
  );
  const items = new Map<number, Item>();
  for (const item of catalog.items) {
    if (ids.has(item.id) && item.id !== 0) {
      if (items.has(item.id)) {
        throw new Error(
          `Ambiguous Atelier hash ${item.id}. Refresh the catalog.`,
        );
      }
      items.set(item.id, item);
    }
  }
  const body = female === undefined ? false : female;
  let recipe;
  try {
    recipe = decode(JSON.stringify({ guardian, female: body, pieces }), items);
  } catch {
    throw new Error(
      "Unsupported item or body in Atelier. Refresh the catalog or choose another look.",
    );
  }
  url.pathname = "/fashion";
  url.hash = encodeURIComponent(JSON.stringify(recipe));
  return {
    url: url.href,
    recipe,
    bodyNote:
      female === undefined
        ? "The export omits body type. Preview uses the masculine body by default."
        : "",
  };
}
