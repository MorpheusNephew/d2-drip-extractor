import { DatabaseSync } from "node:sqlite";
import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import { unzipSync } from "fflate";
import { join } from "node:path";

const armorChannels = [662199250, 1367384683, 218592586];
const root = ".fashion";
const key = process.env.BUNGIE_API_KEY;
async function download(path, api = false) {
  if (!path.startsWith(api ? "/Platform/" : "/common/destiny2_content/")) {
    throw Error("Unexpected manifest path");
  }
  const response = await fetch("https://www.bungie.net" + path, {
    headers: api ? { "X-API-Key": key } : {},
    redirect: "error",
  });
  if (!response.ok) {
    throw Error("Bungie returned " + response.status);
  }
  return response;
}
const file = process.argv.slice(2).find((a) => !a.startsWith("--"));
if (!file && !key) {
  throw Error(
    "Set BUNGIE_API_KEY in .env.local or supply the local manifest response path",
  );
}
const envelope = file
  ? JSON.parse(await readFile(file, "utf8"))
  : await (await download("/Platform/Destiny2/Manifest/", true)).json();
if (envelope.ErrorCode !== 1 || !envelope.Response) {
  throw Error("Manifest unavailable");
}
const {
  version: manifestVersion,
  mobileGearAssetDataBases,
  jsonWorldComponentContentPaths,
} = envelope.Response;
const version = manifestVersion + "-dyes2";
if (
  typeof manifestVersion !== "string" ||
  !/^[\w.-]+$/.test(manifestVersion) ||
  manifestVersion.startsWith(".")
) {
  throw Error("Invalid version");
}
await mkdir(root, { recursive: true });
const current = join(root, "current");
if (
  (await readFile(current, "utf8").catch(() => null)) === version &&
  !process.argv.includes("--refresh")
) {
  console.log("Catalog current", version);
  process.exit(0);
}
const dir = join(root, version);
await mkdir(dir, { recursive: true });
const archive = await download(
  mobileGearAssetDataBases.find((d) => d.version === 2).path,
);
const database = join(dir, "gear.db");
await writeFile(
  database,
  Object.values(unzipSync(new Uint8Array(await archive.arrayBuffer())))[0],
);
const db = new DatabaseSync(database, { readOnly: true });
const lookup = db.prepare(
  "select json from DestinyGearAssetsDefinition where id=?",
);
const definitions = await (
  await download(
    jsonWorldComponentContentPaths.en.DestinyInventoryItemDefinition,
  )
).json();
const collectibles = await (
  await download(jsonWorldComponentContentPaths.en.DestinyCollectibleDefinition)
).json();
const seasons = await (
  await download(jsonWorldComponentContentPaths.en.DestinySeasonDefinition)
).json();
const marks = new Map();
const names = Object.values(seasons)
  .map((s) => s.displayProperties?.name)
  .filter((name) => name && /^Season of/.test(name));
function origin(item) {
  return (
    collectibles[item.collectibleHash]?.sourceString?.replace(
      /^Source: /,
      "",
    ) || "Unknown"
  );
}
function seasonName(item) {
  const text = origin(item);
  return (
    names.find((name) => text.startsWith(name)) ??
    text.match(/^Episode:? (Echoes|Revenant|Heresy)/)?.[1]
  );
}
for (const item of Object.values(definitions)) {
  const mark = item.iconWatermark,
    name = seasonName(item);
  if (mark && name) {
    marks.set(
      mark,
      marks.has(mark) && marks.get(mark) !== name ? "Unknown" : name,
    );
  }
}
const items = [],
  assets = {};
for (const item of Object.values(definitions)) {
  const {
    hash,
    itemType,
    itemSubType,
    displayProperties: display,
    inventory,
    plug,
  } = item;
  if (!display?.name || !display.icon || item.redacted) {
    continue;
  }
  const ornament =
    /^armor_skins_(hunter|titan|warlock|shared)_(exotic_)?(head|arms|chest|legs|class)$/.exec(
      plug?.plugCategoryIdentifier,
    );
  let slot = itemSubType - 26,
    kind = "armor",
    guardian = item.classType;
  if (
    itemSubType === 20 &&
    itemType === 19 &&
    plug?.plugCategoryIdentifier === "shader"
  ) {
    kind = "shader";
    slot = -1;
    guardian = 3;
  } else if (itemType === 19 && ornament) {
    kind = "ornament";
    guardian = ["titan", "hunter", "warlock", "shared"].indexOf(ornament[1]);
    slot = ["head", "arms", "chest", "legs", "class"].indexOf(ornament[3]);
  } else if (itemType !== 2 || slot < 0 || slot > 4 || guardian > 2) {
    continue;
  }
  const row = lookup.get(hash | 0);
  if (!row) {
    continue;
  }
  const gear = JSON.parse(Buffer.from(row.json).toString());
  const content = gear.content?.find((c) => c.platform === "mobile");
  if (
    !gear.gear?.length ||
    !content ||
    (kind !== "shader" && !content.geometry?.length)
  ) {
    continue;
  }
  const defaultSlots = armorChannels.map(
    (channel) =>
      item.translationBlock?.defaultDyes?.find((d) => d.channelHash === channel)
        ?.dyeHash ?? null,
  );
  const channels = (item.translationBlock?.customDyes ?? [])
    .filter((d) => armorChannels.includes(d.channelHash))
    .map((d) => d.dyeHash);
  if (kind === "shader" && !channels.length) {
    continue;
  }
  items.push({
    id: hash,
    kind,
    slot,
    guardian,
    name: display.name,
    icon: display.icon,
    tier: inventory.tierType,
    exotic: !!ornament?.[2],
    source: origin(item),
    season: seasonName(item) || marks.get(item.iconWatermark) || "Unknown",
  });
  assets[hash] = { gear: gear.gear[0], content, channels, defaultSlots };
}
db.close();
await writeFile(join(dir, "catalog.json"), JSON.stringify({ version, items }));
await writeFile(join(dir, "assets.json"), JSON.stringify(assets));
await writeFile(current + ".tmp", version);
await rename(current + ".tmp", current);
for (const k of ["armor", "ornament", "shader"]) {
  console.log(k, items.filter((i) => i.kind === k).length);
}
