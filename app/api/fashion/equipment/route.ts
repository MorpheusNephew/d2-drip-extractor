import { getServerSession } from "next-auth";
import type { DestinyProfileResponse } from "bungie-api-ts/destiny2";
import { authConfig } from "@/auth";
import { bungieClient } from "@/lib/bungie";
export async function GET() {
  const headers = { "Cache-Control": "private, no-store" };
  const session = await getServerSession(authConfig);
  if (
    !session?.accessToken ||
    !session.destinyMembershipId ||
    session.destinyMembershipType == null
  ) {
    return new Response(null, { status: 401, headers });
  }
  try {
    const profile = await bungieClient.get<DestinyProfileResponse>(
      "/Destiny2/" +
        session.destinyMembershipType +
        "/Profile/" +
        session.destinyMembershipId +
        "/",
      session.accessToken,
      { components: "100,102,200,201,205,206,305" },
    );
    const characters = profile.characters?.data,
      equipped = profile.characterEquipment?.data,
      sockets = profile.itemComponents?.sockets?.data;
    if (!characters || !equipped || !sockets) {
      throw Error("Incomplete equipment");
    }
    const inventory = new Map<string, number>();
    const buckets = [
      profile.profileInventory?.data,
      ...Object.values(profile.characterInventories?.data ?? {}),
      ...Object.values(equipped),
    ];
    for (const bucket of buckets) {
      for (const i of bucket?.items ?? []) {
        if (i.itemInstanceId) {
          inventory.set(i.itemInstanceId, i.itemHash);
        }
      }
    }
    const results = Object.entries(characters).flatMap(([id, c]) => {
      const body = { guardian: c.classType, female: c.genderType === 1 };
      const current = {
        ...body,
        equipment: (equipped[id]?.items ?? []).map((i) => ({
          hash: i.itemHash,
          plugs: (sockets[i.itemInstanceId ?? ""]?.sockets ?? [])
            .map((s) => s.plugHash)
            .filter(Boolean),
        })),
      };
      const saved = (
        profile.characterLoadouts?.data?.[id]?.loadouts ?? []
      ).flatMap((outfit, index) => {
        const equipment = outfit.items.flatMap((i) => {
          const hash = inventory.get(i.itemInstanceId);
          return hash ? [{ hash, plugs: i.plugItemHashes ?? [] }] : [];
        });
        return equipment.length
          ? [{ ...body, loadout: index + 1, equipment }]
          : [];
      });
      return [current, ...saved];
    });
    return Response.json(results, { headers });
  } catch {
    return new Response(null, { status: 502, headers });
  }
}
