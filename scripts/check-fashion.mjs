import { chromium } from "playwright";
import assert from "node:assert/strict";
const origin = process.env.FASHION_ORIGIN ?? "http://localhost:3049";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 860 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (m) => {
    if (m.text().includes("Shader Error")) {
      errors.push(m.text());
    }
  });
  const button = (name) => page.getByRole("button", { name, exact: true });
  const canvas = page.locator("canvas");
  const changed = async (previous, label) => {
    for (let attempt = 0; attempt < 12; attempt++) {
      const now = await canvas.screenshot();
      if (!now.equals(previous)) {
        console.log(label, "changed visible pixels");
        return;
      }
      await page.waitForTimeout(100);
    }
    throw Error(label + " did not change visible pixels");
  };
  const ready = async () => {
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
    await page
      .waitForFunction(
        () => document.querySelector("canvas")?.dataset.ready === "true",
        null,
        { timeout: 35000 },
      )
      .catch(async () => {
        throw Error(
          (await page.getByRole("status").allTextContents()).join(" ") ||
            "No scene",
        );
      });
  };
  const recipe = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("fashion.v1.look")));
  await page.goto(origin + "/fashion");
  await ready();
  const before = await canvas.screenshot();
  for (const name of ["Hunter", "Titan", "Warlock"]) {
    await page.getByLabel("Guardian class").selectOption({ label: name });
    for (let i = 0; i < 2; i++) {
      await page.getByText(/^Body/).click();
      await ready();
    }
    console.log(name, "both bodies loaded");
  }
  await page.getByLabel("Guardian class").selectOption({ label: "Hunter" });
  await ready();
  const start = await recipe();
  for (let slot = 0; slot < 5; slot++) {
    await page
      .locator("aside:first-of-type button[aria-pressed]")
      .nth(slot)
      .click();
    await button("armor").click();
    await page.locator("button[title]").first().click();
    await ready();
    assert.notEqual(
      (await recipe()).pieces[slot].base,
      start.pieces[slot].base,
    );
  }
  await button("Reset").click();
  await ready();
  await page
    .locator("aside:first-of-type button[aria-pressed]")
    .first()
    .click();
  await button("Inspect Helmet").click();
  await ready();
  const helmet = await canvas.screenshot();
  await button("Full body").click();
  await ready();
  await changed(helmet, "inspect");
  await button("ornament").click();
  await page.locator("button[title]").first().click();
  await ready();
  assert.ok((await recipe()).pieces[0].ornament);
  const originalFinish = await canvas.screenshot();
  await button("shader").click();
  await page.getByLabel("Search shader").fill("Vanguard Unity");
  await page.getByTitle("Vanguard Unity", { exact: true }).first().click();
  await ready();
  await changed(originalFinish, "individual shader");
  assert.deepEqual(
    (await recipe()).pieces.map((p) => p.shader),
    [1400453406, 0, 0, 0, 0],
  );
  await page.getByLabel("All slots").check();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.getByLabel("Search shader").fill("Nothing Given");
  await page.getByTitle("Nothing Given", { exact: true }).first().click();
  await ready();
  await button("Pause shader").click();
  await button("Resume shader").waitFor();
  const pixels = () => canvas.evaluate((element) => element.toDataURL());
  const frozen = await pixels();
  await page.waitForTimeout(350);
  assert.ok((await pixels()) === frozen, "paused shader drifted");
  await button("Resume shader").click();
  await changed(await canvas.screenshot(), "animated shader");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await button("Pause shader").waitFor({ state: "hidden" });
  const still = await pixels();
  await page.waitForTimeout(350);
  assert.ok((await pixels()) === still, "reduced motion shader drifted");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.getByLabel("Search shader").fill("Calus's Selected");
  await page.getByTitle("Calus's Selected", { exact: true }).first().click();
  await ready();
  assert.ok((await recipe()).pieces.every((p) => p.shader === 1422712818));
  await changed(before, "outfit");
  const box = await canvas.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  const front = await canvas.screenshot();
  await page.mouse.down();
  await page.mouse.move(box.x + 60, box.y + 200, { steps: 5 });
  await page.mouse.up();
  await changed(front, "orbit");
  const rotated = await canvas.screenshot();
  await page.mouse.wheel(0, -180);
  await page.waitForTimeout(200);
  await changed(rotated, "zoom");
  await button("Compare").click();
  await page.waitForFunction(
    () => document.querySelectorAll("canvas[data-ready=true]").length === 2,
  );
  await button("End comparison").click();
  await ready();
  page.once("dialog", (d) => d.accept("Nightfall"));
  await button("Save outfit").click();
  await button("Share").click();
  const url = await page.evaluate(() => navigator.clipboard.readText());
  const saved = await recipe();
  assert.deepEqual(
    JSON.parse(decodeURIComponent(new URL(url).hash.slice(1))),
    saved,
  );
  await page.reload();
  await ready();
  assert.deepEqual(await recipe(), saved);
  await button("Reset").click();
  await page.getByLabel("Saved outfits").selectOption("Nightfall");
  assert.deepEqual(await recipe(), saved);
  await checkFragments(page, saved);
  const guest = await browser.newPage({
    viewport: { width: 390, height: 844 },
  });
  await guest.goto(url);
  await guest.waitForSelector("canvas[data-ready=true]");
  assert.equal(
    await guest.getByText("Calus's Selected", { exact: true }).count(),
    5,
  );
  assert.ok(
    await guest.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await checkAccountSwitch(browser, origin);
  assert.deepEqual(errors, []);
  console.log(
    "Slots, ornament, shader scopes, orbit, zoom, named save, reload and guest link passed",
  );
} finally {
  await browser.close();
}

async function checkFragments(page, saved) {
  const navigate = (hash) =>
    page.evaluate((fragment) => {
      location.hash = fragment;
    }, hash);
  const first = page.getByRole("button", {
    name: saved.female ? /Body 2/ : /Body 1/,
  });
  const second = page.getByRole("button", {
    name: saved.female ? /Body 1/ : /Body 2/,
  });
  const undo = page.getByRole("button", { name: /Undo/ });
  const redo = page.getByRole("button", { name: /Redo/ });
  const fragment = encodeURIComponent(JSON.stringify(saved));
  const alternate = encodeURIComponent(
    JSON.stringify({ ...saved, female: !saved.female }),
  );
  const unavailable = page.getByText(/Outfit unavailable/);
  const started = await page.evaluate(() => performance.timeOrigin);
  assert.ok(await undo.isEnabled());
  await navigate(alternate);
  await second.waitFor();
  assert.ok(await undo.isDisabled());
  await navigate(fragment);
  await first.waitFor();
  await page.goBack();
  await second.waitFor();
  await page.goForward();
  await first.waitFor();
  await first.press("Enter");
  await second.waitFor();
  assert.equal(new URL(page.url()).hash, "");
  await undo.click();
  await first.waitFor();
  assert.ok(await redo.isEnabled());
  await navigate("%broken");
  await unavailable.waitFor();
  assert.ok(await redo.isDisabled());
  await navigate(alternate);
  await second.waitFor();
  await unavailable.waitFor({ state: "hidden" });
  assert.equal(await page.evaluate(() => performance.timeOrigin), started);
  assert.deepEqual(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("fashion.v1.saved")).Nightfall,
    ),
    saved,
  );
  console.log(
    "Same-document fragments, history, edit isolation and recovery passed",
  );
}

async function checkAccountSwitch(browser, origin) {
  const page = await browser.newPage();
  let member = "first";
  const release = Promise.withResolvers();
  const pending = Promise.withResolvers();
  await page.route("**/api/auth/session", (route) =>
    route.fulfill({
      json: member ? { user: {}, destinyMembershipId: member } : {},
    }),
  );
  await page.route("**/api/drip", (route) =>
    route.fulfill({
      json: {
        shaders: [],
        ownedArmorByClass: {},
        universalOrnamentsByClass: {},
        armorSpecificOrnamentsByClass: {},
        ownedExoticArmor: [],
      },
    }),
  );
  await page.route("**/api/fashion/equipment", async (route) => {
    const first = member === "first";
    if (first) {
      pending.resolve();
      await release.promise;
    }
    await route.fulfill({
      json: [{ guardian: first ? 0 : 2, female: false, equipment: [] }],
    });
  });
  const read = page.getByRole("button", { name: "Read equipment" });
  const select = page.getByLabel("Import Guardian");
  async function switchTo(id) {
    member = id;
    await Promise.all([
      page.waitForResponse("**/api/auth/session"),
      page.evaluate(() =>
        document.dispatchEvent(new Event("visibilitychange")),
      ),
    ]);
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
  }
  await page.goto(origin + "/fashion");
  await read.click();
  await pending.promise;
  await switchTo("second");
  await read.click();
  await select.waitFor();
  const late = page.waitForResponse("**/api/fashion/equipment");
  release.resolve();
  await (await late).finished();
  const filter = page.getByLabel("Filter", { exact: true });
  await filter.selectOption("owned");
  assert.match(await select.innerText(), /Warlock Equipped/);
  await switchTo("");
  await read.waitFor({ state: "hidden" });
  assert.equal(await select.count(), 0);
  assert.equal(await filter.inputValue(), "all");
  await page.close();
  console.log("Synthetic delayed account switch and sign-out passed");
}
