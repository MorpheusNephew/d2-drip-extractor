import type {
  DestinyManifest,
  DestinyInventoryItemDefinition,
  DestinyCollectibleDefinition,
  DestinyPlugSetDefinition,
} from "bungie-api-ts/destiny2";

import { bungieClient, BUNGIE_BASE } from "@/lib/bungie";

export async function fetchDestinyManifest(
  accessToken: string
): Promise<DestinyManifest> {
  return bungieClient.get<DestinyManifest>("/Destiny2/Manifest", accessToken);
}

export interface ManifestSlice {
  inventoryItemsByHash: Map<number, DestinyInventoryItemDefinition>;
  collectiblesByHash: Map<number, DestinyCollectibleDefinition>;
  plugSetsByHash: Map<number, DestinyPlugSetDefinition>;
}

async function loadDefinitions<T extends object>(path: string): Promise<Map<number, T>> {
  if (!path?.startsWith("/")) {
    throw new Error("Missing manifest component");
  }
  const response = await fetch(BUNGIE_BASE + path);
  if (!response.ok) {
    throw new Error(`Manifest request failed with status ${response.status}`);
  }
  const data: unknown = await response.json();
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Invalid manifest component");
  }
  const definitions = new Map<number, T>();
  for (const [key, value] of Object.entries(data)) {
    const hash = Number(key);
    if (
      !Number.isSafeInteger(hash) ||
      String(hash) !== key ||
      !value ||
      typeof value !== "object" ||
      Array.isArray(value)
    ) {
      throw new Error("Invalid manifest definition");
    }
    definitions.set(hash, value as T);
  }
  return definitions;
}

export async function loadManifestSlice(
  accessToken: string,
  language = "en"
): Promise<ManifestSlice> {
  const manifest = await fetchDestinyManifest(accessToken);

  const paths = manifest.jsonWorldComponentContentPaths[language];
  if (!paths) {
    throw new Error(`No manifest for language ${language}`);
  }

  const [inventoryItemsByHash, collectiblesByHash, plugSetsByHash] =
    await Promise.all([
      loadDefinitions<DestinyInventoryItemDefinition>(paths.DestinyInventoryItemDefinition),
      loadDefinitions<DestinyCollectibleDefinition>(paths.DestinyCollectibleDefinition),
      loadDefinitions<DestinyPlugSetDefinition>(paths.DestinyPlugSetDefinition),
    ]);

  return { inventoryItemsByHash, collectiblesByHash, plugSetsByHash };
}
