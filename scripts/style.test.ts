import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { text } from "node:stream/consumers";
import assert from "node:assert/strict";
import test from "node:test";
import { loadOwnedCosmetics } from "@/lib/destiny/cosmetics";
import { syntheticBungie } from "@/lib/destiny/synthetic-guardian";

test("agent CLI pins file and snapshot choices, validates recipes and protects credentials", async (t) => {
  t.mock.method(globalThis, "fetch", syntheticBungie());
  const data = await loadOwnedCosmetics({
    accessToken: "test",
    membershipType: 1,
    destinyMembershipId: "test",
  });
  const character = data.characterArmorDrip[0];
  character.characterId = "private-id";
  data.characterArmorDrip = [character];
  const slots = ["helmet", "gauntlets", "chest", "legs", "classItem"] as const;
  character.armorSlots = slots.map((slot, i) => ({
    ...character.armorSlots[0],
    slot,
    baseItemHash: 100 + i,
  }));
  const folder = await mkdtemp(join(tmpdir(), "drip-"));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const file = join(folder, "export.json");
  await writeFile(file, JSON.stringify(data));
  const key = "drip_" + "a".repeat(43);
  let expired = false;
  const server = createServer((req, res) => {
    if (req.url === "/api/agent/drip") {
      assert.equal(req.headers.authorization, "Bearer " + key);
      if (expired) {
        res.writeHead(401).end(key);
        return;
      }
      res.end(JSON.stringify(data));
      return;
    }
    assert.equal(req.url, "/api/fashion");
    assert.equal(req.headers.authorization, undefined);
    res.end(
      JSON.stringify({
        items: [
          ...slots.map((_, slot) => ({
            id: 100 + slot,
            slot,
            guardian: 1,
            kind: "armor",
          })),
          { id: 20, slot: 0, guardian: 1, kind: "ornament" },
          { id: 25, kind: "shader" },
        ],
      }),
    );
  });
  server.listen(0, "127.0.0.1");
  t.after(() => {
    server.close();
  });
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const origin = "http://127.0.0.1:" + address.port;
  async function cli(args: string[], input?: unknown, error?: RegExp) {
    const child = spawn(
      process.execPath,
      [
        "--import",
        "tsx",
        "scripts/style.ts",
        "--class",
        "Hunter",
        ...args,
        ...(input ? ["--resolve"] : []),
      ],
      { env: { ...process.env, DRIP_KEY: key, DRIP_URL: origin } },
    );
    const result = Promise.all([
      once(child, "close"),
      text(child.stdout),
      text(child.stderr),
    ]);
    child.stdin.end(JSON.stringify(input));
    const [[code], out, err] = await result;
    assert.doesNotMatch(out + err, new RegExp(key + "|private-id|Wishlist"));
    if (error) {
      assert.equal(code, 1);
      assert.equal(out, "");
      assert.match(err, error);
      return;
    }
    assert.equal(code, 0, err);
    return JSON.parse(out);
  }
  const args = ["--file", file, "--origin", origin];
  const { revision, count } = await cli(args);
  assert.equal(count, 3);
  const looks = [-1, 0, 1].map((i) => ({
    name: "Look " + i,
    concept: "Frost",
    pieces: slots.map((slot, index) => ({
      slot,
      ornament: -1,
      shader: i === index ? 0 : -1,
    })),
  }));
  const input = { revision, looks };
  const result = await cli(args, input);
  assert.equal(
    new Set(result.looks.map((l: { url: string }) => l.url)).size,
    3,
  );
  assert.deepEqual(await cli([], input), result);
  await cli([], { revision, looks: [looks[0], looks[0]] }, /Duplicate/);
  await cli(["--body", "feminine"], input, /changed/);
  const excluded = await cli(["--exclude", "25"]);
  assert.deepEqual(excluded.shaders, []);
  await cli(
    ["--exclude", "25"],
    { ...input, revision: excluded.revision },
    /excluded/,
  );
  looks[0].pieces[0].ornament = 21;
  await cli([], input, /Invalid cosmetic/);
  expired = true;
  await cli([], undefined, /Expired/);
  await writeFile(file, "{" + key);
  await cli(args, undefined, /JSON/);
});
