import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer, get } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { text } from "node:stream/consumers";
import test from "node:test";
import { chromium, type Page } from "playwright";
import { resolveOutfit } from "@/lib/destiny/outfit";
import type { Catalog, Outfit } from "@/lib/fashion/outfit";
import type { DripResponse } from "@/types/drip";

const app = "http://127.0.0.1:3155";
const slots = ["helmet", "gauntlets", "chest", "legs", "classItem"] as const;
const bases = [477057676, 89619507, 385045066, 20158663, 555828571];
const shaders = [1400453406, 1422712818];
const ornament = 90191153;
const key = "drip_" + "a".repeat(43);

function collection(catalog: Catalog): DripResponse {
  const byId = new Map(catalog.items.map((item) => [item.id, item]));
  const empty = { hunter: [], titan: [], warlock: [], unknown: [] };
  const mask = {
    slot: "helmet" as const,
    classType: 1,
    itemHash: ornament,
    name: "Owned",
    icon: "",
    isUniversal: true,
    appliesToItemHashes: [],
    appliesToItemNames: [],
  };
  const armorSlots = slots.map((slot, index) => {
    const item = byId.get(bases[index]);
    assert.ok(item, "Prepare the documented catalog before running");
    assert.equal(item.tier === 6, index === 1);
    return {
      slot,
      baseItemHash: item.id,
      baseItemName: item.name,
      tierType: item.tier,
      isExotic: item.tier === 6,
      classType: 1,
      icon: "",
      availableUniversalOrnaments: [ornament, 21],
      availableArmorSpecificOrnaments: [24],
    };
  });
  return {
    characterArmorDrip: [
      { characterId: "private-hunter", classType: 1, armorSlots },
    ],
    ownedArmorByClass: empty,
    ownedExoticArmor: [],
    shaders: shaders.map((itemHash) => ({
      itemHash,
      name: "Duplicate",
      collectibleHash: itemHash + 1,
      icon: "",
    })),
    universalOrnamentsByClass: { ...empty, hunter: [mask] },
    wishlistUniversalOrnamentsByClass: {
      ...empty,
      hunter: [{ ...mask, itemHash: 21, name: "Wishlist" }],
    },
    armorSpecificOrnamentsByClass: {
      ...empty,
      hunter: [
        {
          ...mask,
          slot: "gauntlets",
          isUniversal: false,
          itemHash: 24,
          name: "Incompatible",
          appliesToItemHashes: [999],
        },
      ],
    },
  };
}

const proposals = [-1, 0, 1].map((shader, i) => ({
  name: "Look " + i,
  concept: "Frost",
  pieces: slots.map((slot, index) => ({
    slot,
    ornament: index ? -1 : 0,
    shader: index === 0 ? shader : -1,
  })),
}));
function expected(index: number): Outfit {
  return {
    guardian: 1,
    female: true,
    pieces: bases.map((base, i) => ({
      base,
      ornament: i ? 0 : ornament,
      shader: i ? 0 : (shaders[index - 1] ?? 0),
    })),
  };
}

async function inspect(page: Page, recipe: Outfit) {
  await page.locator('canvas[data-ready="true"]').waitFor({ timeout: 45000 });
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export JSON" }).click();
  const result = JSON.parse(
    await readFile(await (await pending).path(), "utf8"),
  );
  assert.deepEqual(result, recipe);
}

test(
  "owned look links render the exact file, snapshot and stylist selections",
  { timeout: 480000 },
  async (t) => {
    const catalog: Catalog = await (await fetch(app + "/api/fashion")).json();
    const data = collection(catalog);
    const dir = await mkdtemp(join(tmpdir(), "atelier-links-"));
    t.after(() => rm(dir, { recursive: true, force: true }));
    const file = join(dir, "export.json");
    await writeFile(file, JSON.stringify(data));
    // Keep one synthetic origin for both the CLI and real Next.js viewer.
    let expired = true;
    let stale = true;
    const server = createServer((req, res) => {
      if (req.url === "/api/agent/drip") {
        assert.equal(req.headers.authorization, "Bearer " + key);
        res
          .writeHead(expired ? 401 : 200)
          .end(JSON.stringify(expired ? {} : data));
        return;
      }
      if (req.url === "/api/fashion" && stale) {
        res.end(
          JSON.stringify({
            ...catalog,
            items: catalog.items.filter((i) => i.id !== ornament),
          }),
        );
        return;
      }
      if (req.method !== "GET" || !req.url?.startsWith("/")) {
        res.writeHead(405).end();
        return;
      }
      get(app + req.url, (upstream) => {
        res.writeHead(upstream.statusCode ?? 500, upstream.headers);
        upstream.pipe(res);
      }).on("error", () => res.writeHead(502).end());
    });
    server.listen(0, "127.0.0.1");
    t.after(() => {
      server.close();
    });
    await once(server, "listening");
    const address = server.address();
    assert.ok(address && typeof address === "object");
    const origin = "http://127.0.0.1:" + address.port;
    async function cli(fileMode: boolean, input?: unknown, error?: RegExp) {
      const child = spawn(
        process.execPath,
        [
          "--import",
          "tsx",
          "scripts/style.ts",
          "--class",
          "Hunter",
          "--body",
          "feminine",
          ...(fileMode ? ["--file", file, "--origin", origin] : []),
          ...(input ? ["--resolve"] : []),
        ],
        { env: { ...process.env, DRIP_URL: origin, DRIP_KEY: key } },
      );
      const result = Promise.all([
        once(child, "close"),
        text(child.stdout),
        text(child.stderr),
      ]);
      child.stdin.end(JSON.stringify(input));
      const [[code], out, err] = await result;
      assert.doesNotMatch(
        out + err,
        /private-hunter|Wishlist|Incompatible|drip_/,
      );
      if (error) {
        assert.equal(code, 1);
        assert.match(err, error);
        return;
      }
      assert.equal(code, 0, err);
      return JSON.parse(out);
    }
    await cli(false, undefined, /Expired/);
    expired = false;
    const listing = await cli(false);
    assert.deepEqual(await cli(true), listing);
    assert.deepEqual(
      listing.slots.map((s: { ornaments: unknown[] }) => s.ornaments.length),
      [1, 0, 0, 0, 0],
    );
    const input = { revision: listing.revision, looks: proposals };
    const invalid = structuredClone(input);
    invalid.looks[0].pieces[1].ornament = 0;
    await cli(false, invalid, /Invalid cosmetic/);
    await cli(true, input, /Refresh the catalog/);
    stale = false;
    const snapshot = await cli(false, input);
    assert.deepEqual(await cli(true, input), snapshot);
    const expectedLinks = proposals.map(
      (_, i) =>
        origin + "/fashion#" + encodeURIComponent(JSON.stringify(expected(i))),
    );
    const links: string[] = snapshot.looks.map(
      (look: { url: string }) => look.url,
    );
    assert.deepEqual(links, expectedLinks);
    assert.equal(new Set(links).size, 3);

    const browser = await chromium.launch({
      args: ["--enable-unsafe-swiftshader"],
    });
    t.after(() => browser.close());
    for (const width of [390, 1280]) {
      const context = await browser.newContext({
        viewport: { width, height: 860 },
      });
      const page = await context.newPage();
      for (const [i, link] of links.entries()) {
        const preview = await context.newPage();
        await preview.goto(link);
        await inspect(preview, expected(i));
        if (i === 0) {
          preview.once("dialog", (d) => d.accept("Keep"));
          await preview.getByRole("button", { name: "Save outfit" }).click();
        }
        await preview.close();
      }
      await page.route("**/api/auth/session", (r) =>
        r.fulfill({
          json: {
            user: { name: "Test" },
            destinyMembershipId: "private-member",
            destinyMembershipType: 1,
            accessToken: "synthetic-access",
          },
        }),
      );
      await page.route("**/api/drip", (r) => r.fulfill({ json: data }));
      await page.route("**/api/outfit", (r) =>
        r.fulfill({
          json: resolveOutfit(r.request().postDataJSON().catalog, proposals[2]),
        }),
      );
      await page.goto(origin);
      await page.getByLabel("Provider API key").fill("synthetic-provider");
      await page.getByLabel("Theme").fill("Frost");
      await page
        .getByRole("button", { name: "Generate outfit" })
        .press("Enter");
      await page.getByLabel("Preview body").selectOption("2");
      const link = page.getByRole("link", { name: "Preview in Atelier" });
      await link.waitFor();
      assert.equal(await link.getAttribute("href"), links[2]);
      const popup = page.waitForEvent("popup");
      await link.press("Enter");
      const preview = await popup;
      await inspect(preview, expected(2));
      await preview.getByLabel("Saved outfits").selectOption("Keep");
      await inspect(preview, expected(0));
      await context.close();
      t.diagnostic(width + "px passed");
    }
  },
);
