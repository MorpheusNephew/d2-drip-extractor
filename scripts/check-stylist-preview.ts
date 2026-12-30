import assert from "node:assert/strict";
import type { Page } from "playwright";
import { resolveOutfit } from "@/lib/destiny/outfit";
import type { DripResponse } from "@/types/drip";

export async function checkStylistPreview(
  page: Page,
  collection: DripResponse,
) {
  const data = structuredClone(collection);
  const [hunter] = data.characterArmorDrip;
  const [helmet] = hunter.armorSlots;
  const slots = ["helmet", "gauntlets", "chest", "legs", "classItem"] as const;
  hunter.armorSlots = slots.map((slot, i) => ({
    ...helmet,
    slot,
    baseItemHash: 10 + i,
    availableUniversalOrnaments: i ? [] : [20],
  }));
  await page.route("**/api/drip", (route) => route.fulfill({ json: data }));
  let generations = 0;
  await page.route("**/api/outfit", (route) => {
    generations++;
    const pieces = slots.map((slot, i) => ({
      slot,
      ornament: i ? -1 : 0,
      shader: i || generations > 1 ? -1 : 0,
    }));
    const json = resolveOutfit(route.request().postDataJSON().catalog, {
      name: "Winter " + generations,
      concept: "Ice",
      pieces,
    });
    return route.fulfill({ json });
  });
  let stale = true;
  await page.route("**/api/fashion", (route) =>
    route.fulfill({
      json: {
        version: "test",
        items: stale
          ? []
          : [
              ...slots.map((_, slot) => ({
                id: 10 + slot,
                kind: "armor",
                slot,
                guardian: 1,
              })),
              { id: 20, kind: "ornament", slot: 0, guardian: 1 },
              { id: 25, kind: "shader" },
            ],
      },
    }),
  );
  await page.reload();
  await page.getByLabel("Provider API key").fill("synthetic-provider");
  await page.getByLabel("Theme").fill("Frostbound");
  await page.getByRole("button", { name: "Generate outfit" }).press("Enter");
  const link = page.getByRole("link", { name: "Preview in Atelier" });
  const retry = page.getByRole("button", { name: "Retry preview" });
  await retry.waitFor();
  assert.equal(await link.count(), 0);
  assert.match(await page.locator("article").innerText(), /Owned/);
  stale = false;
  await retry.press("Enter");
  const expected = (female: boolean, shader: number) =>
    new URL(
      "/fashion#" +
        encodeURIComponent(
          JSON.stringify({
            guardian: 1,
            female,
            pieces: slots.map((_, i) => ({
              base: 10 + i,
              ornament: i ? 0 : 20,
              shader: i ? 0 : shader,
            })),
          }),
        ),
      page.url(),
    ).href;
  assert.equal(await link.getAttribute("href"), expected(false, 25));
  await page.getByLabel("Preview body").selectOption("2");
  assert.equal(await link.getAttribute("href"), expected(true, 25));
  // Stop at the preview boundary. Rendering requires the prepared catalog.
  await page
    .context()
    .route("**/fashion", (route) =>
      route.fulfill({ contentType: "text/html", body: "Atelier" }),
    );
  const popup = page.waitForEvent("popup");
  await link.press("Enter");
  const preview = await popup;
  await preview.waitForURL(expected(true, 25));
  await preview.close();
  assert.equal(generations, 1);
  await page.getByRole("button", { name: "Try another look" }).press("Enter");
  await page.getByText("Winter 2", { exact: true }).waitFor();
  assert.equal(await link.getAttribute("href"), expected(true, 0));
  assert.equal(generations, 2);
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    page.viewportSize()?.width,
  );
  await page.route("**/api/auth/session", (route) =>
    route.fulfill({ json: {} }),
  );
  await page.evaluate(() =>
    document.dispatchEvent(new Event("visibilitychange")),
  );
  await link.waitFor({ state: "detached" });
  assert.equal(await page.locator("article").count(), 0);
}
