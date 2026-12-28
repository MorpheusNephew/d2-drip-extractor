import { BUNGIE_API_KEY, BUNGIE_PLATFORM } from "./variables";

export const get = async <T>(
  path: string,
  accessToken: string,
  query?: Record<string, string>
) => {
  const url = new URL(`${BUNGIE_PLATFORM}${path}`);

  if (query) {
    Object.entries(query).forEach(([k, v]) => url.searchParams.set(k, v));
  }

  const res = await fetch(url.toString(), {
    headers: {
      "Content-Type": "application/json",
      "X-API-Key": BUNGIE_API_KEY,
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Bungie GET failed with status ${res.status}`);
  }

  const body: unknown = await res.json();
  if (
    !body ||
    typeof body !== "object" ||
    ("ErrorCode" in body && body.ErrorCode !== 1) ||
    !("Response" in body) ||
    body.Response == null
  ) {
    throw new Error("Bungie did not return a successful response");
  }
  return body.Response as T;
};
