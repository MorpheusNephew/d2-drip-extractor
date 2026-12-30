import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = join(process.cwd(), ".fashion");
let cached: { version: string; assets: Record<string, unknown> } | undefined;
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const id = params.get("item");
  if (id !== null && !/^\d{1,10}$/.test(id)) {
    return new Response(null, { status: 400 });
  }
  try {
    const version = await readFile(join(root, "current"), "utf8");
    const dir = join(root, version);
    if (id === null) {
      return new Response(await readFile(join(dir, "catalog.json"), "utf8"), {
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-cache",
        },
      });
    }
    if (params.get("v") !== version) {
      return new Response(null, { status: 409 });
    }
    if (cached?.version !== version) {
      cached = {
        version,
        assets: JSON.parse(await readFile(join(dir, "assets.json"), "utf8")),
      };
    }
    const asset = cached.assets[id];
    return asset
      ? Response.json(asset, {
          headers: { "Cache-Control": "public, max-age=86400" },
        })
      : new Response(null, { status: 404 });
  } catch {
    return new Response("Prepare the fashion catalog first.", { status: 503 });
  }
}
