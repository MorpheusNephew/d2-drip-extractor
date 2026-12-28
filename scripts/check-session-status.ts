import assert from "node:assert/strict";
import type { Page } from "playwright";

export async function checkSessionStatus(page: Page) {
  const header = page.locator("header").first();
  for (const signedIn of [false, true]) {
    const release = Promise.withResolvers<void>();
    await page.route(
      "**/api/auth/session",
      async (route) => {
        await release.promise;
        const json = signedIn ? { user: {}, destinyMembershipId: "test" } : {};
        await route.fulfill({ json });
      },
      { times: 1 },
    );

    try {
      await Promise.all([
        page.waitForRequest("**/api/auth/session"),
        page.reload(),
      ]);
      assert.equal(await header.getByRole("button").count(), 0);
      await header.getByText("Checking session…").waitFor();
    } finally {
      release.resolve();
    }

    await header.getByText(signedIn ? "Signed in" : "Not Connected").waitFor();
    const action = header.getByRole("button", {
      name: signedIn ? "Sign Out" : "Connect with Bungie",
    });
    await page.keyboard.press("Tab");
    assert.ok(
      await action.evaluate((button) => button === document.activeElement),
    );
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      page.viewportSize()?.width,
    );
  }
}
