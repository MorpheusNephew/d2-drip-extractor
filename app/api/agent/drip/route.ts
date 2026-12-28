import { getServerSession } from "next-auth";
import { authConfig } from "@/auth";
import { loadOwnedCosmetics } from "@/lib/destiny/cosmetics";
import { readSnapshot, refresh, revoke } from "./snapshots";

export const dynamic = "force-dynamic";
function reply(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export function GET(request: Request) {
  const data = readSnapshot(request.headers.get("Authorization"));
  return data
    ? reply(data)
    : reply({ error: "Missing, expired or invalid export key." }, 401);
}

async function manage(request: Request) {
  if (request.headers.get("X-Drip-Action") !== "manage") {
    return reply({ error: "Use the signed-in agent access panel." }, 403);
  }
  const session = await getServerSession(authConfig);
  if (
    !session?.destinyMembershipId ||
    session.destinyMembershipType == null ||
    !session.accessToken
  ) {
    return reply({ error: "Sign in again to manage agent access." }, 401);
  }
  const {
    destinyMembershipId,
    destinyMembershipType: membershipType,
    accessToken,
  } = session;
  const owner = membershipType + "/" + destinyMembershipId;
  if (request.method === "DELETE") {
    revoke(owner);
    return reply({ revoked: true });
  }
  try {
    const grant = await refresh(owner, () =>
      loadOwnedCosmetics({
        destinyMembershipId,
        membershipType,
        accessToken,
      }),
    );
    if (!grant) {
      return reply(
        { error: "Another request changed access. No key was created." },
        409,
      );
    }
    return reply(grant, 201);
  } catch {
    return reply(
      {
        error: "Could not refresh the collection. No key was created.",
        unchanged: true,
      },
      502,
    );
  }
}

export const POST = manage;
export const DELETE = manage;
