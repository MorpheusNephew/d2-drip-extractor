import { getServerSession } from "next-auth";
import { authConfig } from "@/auth";
import { generateOutfit, ProviderError } from "./provider";
import { validCatalog } from "./catalog";

function error(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export async function POST(request: Request) {
  const session = await getServerSession(authConfig);
  if (!session?.accessToken || !session.destinyMembershipId) {
    return error("Sign in again to style your Guardian.", 401);
  }
  if (
    request.headers.get("content-type")?.split(";")[0] !== "application/json"
  ) {
    return error("Expected JSON.", 415);
  }
  const raw = await request.text();
  if (raw.length > 100000) {
    return error("Collection too large for the stylist.", 413);
  }
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return error("Invalid JSON.", 400);
  }
  if (
    (body?.provider !== "OpenAI" && body?.provider !== "OpenRouter") ||
    typeof body.model !== "string" ||
    !/^[a-zA-Z0-9._:/-]{1,120}$/.test(body.model) ||
    typeof body.key !== "string" ||
    !/^[!-~]{1,1024}$/.test(body.key) ||
    body.key.startsWith("drip_")
  ) {
    return error("Check your provider, model and API key.", 400);
  }
  if (
    typeof body?.theme !== "string" ||
    !body.theme.trim() ||
    body.theme.length > 240 ||
    !validCatalog(body.catalog)
  ) {
    return error(
      "Choose a character with equipped armor and enter a short theme.",
      400,
    );
  }

  try {
    const outfit = await generateOutfit(body);
    return Response.json(outfit, { headers: { "Cache-Control": "no-store" } });
  } catch (cause) {
    return error(
      cause instanceof ProviderError
        ? cause.message
        : "Couldn't verify the outfit. Retry or choose a model supporting structured outputs.",
      502,
    );
  }
}
