import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { text } from "node:stream/consumers";
import { parseArgs } from "node:util";
import { outfitCatalog, resolveOutfit } from "@/lib/destiny/outfit";
import { buildPreview, ownedCandidates } from "@/lib/destiny/preview";
import { classes, type Catalog } from "@/lib/fashion/outfit";
import { classTypeLabel } from "@/lib/utils/destiny";
import type { DripResponse } from "@/types/drip";

class UsageError extends Error {}

function appOrigin(value?: string) {
  const url = value && URL.canParse(value) ? new URL(value) : null;
  if (
    !url ||
    url.href !== url.origin + "/" ||
    !(
      url.protocol === "https:" ||
      (url.protocol === "http:" &&
        ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))
    )
  ) {
    throw new UsageError(
      "Set DRIP_URL or file --origin to a trusted HTTPS origin or loopback HTTP origin including port.",
    );
  }
  return url.origin;
}

async function get(url: string, key?: string) {
  const response = await fetch(url, {
    headers: key ? { Authorization: "Bearer " + key } : {},
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  }).catch(() => {
    throw new UsageError(
      "Cannot reach the app. Check the origin, network and running server.",
    );
  });
  if (response.status === 401) {
    throw new UsageError(
      "Expired or invalid snapshot. Create a new key and update DRIP_KEY.",
    );
  }
  if (!response.ok) {
    throw new UsageError(
      "App unavailable. Check the origin and prepare the Atelier catalog.",
    );
  }
  return response.json();
}

async function run() {
  const { values: args } = parseArgs({
    options: {
      class: { type: "string" },
      character: { type: "string" },
      body: { type: "string" },
      count: { type: "string" },
      exclude: { type: "string" },
      file: { type: "string" },
      origin: { type: "string" },
      resolve: { type: "boolean" },
    },
  });
  const count = Number(args.count ?? 3);
  const excluded = new Set(args.exclude?.split(",").map(Number));
  if (
    !Number.isSafeInteger(count) ||
    count < 1 ||
    [...excluded].some((n) => !Number.isInteger(n) || n < 1 || n > 0xffffffff)
  ) {
    throw new UsageError(
      "Choose a positive count and comma-separated item hashes to exclude.",
    );
  }
  if (
    args.body !== undefined &&
    !["masculine", "feminine"].includes(args.body)
  ) {
    throw new UsageError("Choose --body masculine or feminine.");
  }
  const female = args.body === undefined ? undefined : args.body === "feminine";
  const file = args.file !== undefined;
  if (!file && (args.origin !== undefined || !process.env.DRIP_KEY)) {
    throw new UsageError(
      "Snapshot mode requires DRIP_KEY and DRIP_URL. Only use --origin with --file.",
    );
  }
  const origin = appOrigin(file ? args.origin : process.env.DRIP_URL);
  const data: DripResponse = file
    ? JSON.parse(await readFile(args.file!, "utf8"))
    : await get(origin + "/api/agent/drip", process.env.DRIP_KEY);
  const guardians = data.characterArmorDrip.filter((c) =>
    classes.includes(classTypeLabel(c.classType)),
  );
  if (!args.class) {
    if (args.resolve) {
      throw new UsageError("Specify --class to resolve outfits.");
    }
    return { classes: guardians.map((c) => classTypeLabel(c.classType)) };
  }
  const matches = guardians.filter(
    (c) =>
      classTypeLabel(c.classType).toLowerCase() === args.class?.toLowerCase(),
  );
  if (matches.length > 1 && args.character === undefined && !args.resolve) {
    return {
      characters: matches.map((c, i) => ({
        character: i + 1,
        armor: c.armorSlots.map((a) => a.baseItemName),
      })),
    };
  }
  const character =
    matches[Number(args.character ?? (matches.length === 1 ? 1 : 0)) - 1];
  if (!character || typeof character.characterId !== "string") {
    throw new UsageError(
      "Select an available --class and --character number from the list.",
    );
  }
  const { characterId } = character;
  const available = ownedCandidates(data, characterId);
  const visible = (items: { name: string; itemHash: number }[]) =>
    items
      .map((item, index) => ({ ...item, index }))
      .filter((item) => !excluded.has(item.itemHash));
  const slots = available.slots.map((piece) => {
    if (excluded.has(piece.base)) {
      throw new UsageError(
        "An excluded item is equipped. Change gear and refresh the collection.",
      );
    }
    return { ...piece, ornaments: visible(piece.ornaments) };
  });
  const shaders = visible(available.shaders);
  const revision = createHash("sha256")
    .update(
      JSON.stringify({
        characterId,
        available,
        excluded: [...excluded],
        female,
        origin,
        count,
      }),
    )
    .digest("hex");
  if (!args.resolve) {
    return { revision, count, slots, shaders };
  }

  const request = JSON.parse(await text(process.stdin));
  if (request?.revision !== revision) {
    throw new UsageError(
      "Collection or options changed. Read the available choices again.",
    );
  }
  if (
    !Array.isArray(request.looks) ||
    !request.looks.length ||
    request.looks.length > count
  ) {
    throw new UsageError("Submit at least one look up to the requested count.");
  }
  const catalog: Catalog = await get(origin + "/api/fashion");
  const names = outfitCatalog(
    data,
    character,
    classTypeLabel(character.classType),
  );
  const seen = new Set<string>();
  const looks = [];
  let bodyNote = "";
  for (const proposal of request.looks) {
    const { name, concept, pieces, choices } = resolveOutfit(names, proposal);
    if (
      !name.trim() ||
      !concept.trim() ||
      name.length > 100 ||
      concept.length > 500
    ) {
      throw new UsageError(
        "Supply a short name and rationale for each outfit.",
      );
    }
    const preview = buildPreview({
      data,
      characterId,
      origin,
      catalog,
      choices,
      female,
    });
    if (
      preview.recipe.pieces.some(
        (p) => excluded.has(p.ornament) || excluded.has(p.shader),
      )
    ) {
      throw new UsageError(
        "Replace excluded choices using only the listed indexes.",
      );
    }
    if (seen.has(preview.url)) {
      throw new UsageError(
        "Duplicate outfit. Vary the choices or submit fewer distinct looks.",
      );
    }
    seen.add(preview.url);
    bodyNote = preview.bodyNote;
    looks.push({ name, concept, pieces, url: preview.url });
  }
  return { looks, bodyNote, shortfall: count - looks.length };
}

run()
  .then((result) => {
    const output = JSON.stringify(result);
    if (process.env.DRIP_KEY && output.includes(process.env.DRIP_KEY)) {
      throw new UsageError("Unsafe output. Check the source and try again.");
    }
    console.log(output);
  })
  .catch((error) => {
    // Never echo parser errors, response bodies, paths or environment values.
    const known =
      /^(Invalid cosmetic selection|Incomplete outfit|Unexpected slot|Unsupported item or body|Ambiguous Atelier hash|Equip one compatible|Select one known Guardian|Unsupported cosmetic hash)/;
    console.error(
      error instanceof UsageError ||
        (error instanceof Error && known.test(error.message))
        ? error.message
        : "Check options, readable collection JSON and proposed look JSON. Refresh the export or catalog and retry.",
    );
    process.exitCode = 1;
  });
