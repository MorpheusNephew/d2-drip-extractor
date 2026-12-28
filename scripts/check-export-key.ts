import assert from "node:assert/strict";
import type { Page } from "playwright";
import * as agent from "@/app/api/agent/drip/route";

export async function checkExportKey(page: Page) {
  const endpoint = new URL("/api/agent/drip", page.url()).href;
  const key = page.getByLabel(/Export key · expires/);
  const copy = page.getByRole("button", { name: "Copy export key" });
  const create = page.getByRole("button", { name: "Create or replace key" });
  const revoke = page.getByRole("button", { name: "Revoke access" });
  const read = (value: string) =>
    agent.GET(
      new Request(endpoint, { headers: { Authorization: "Bearer " + value } }),
    ).status;

  const original = await key.inputValue();
  await page.route(
    endpoint,
    (route) =>
      route.fulfill({
        status: 502,
        json: { error: "Fixture refresh failed.", unchanged: true },
      }),
    { times: 1 },
  );
  await create.press("Enter");
  await page.getByText("Fixture refresh failed.").waitFor();
  assert.ok((await key.inputValue()) === original);
  assert.equal(read(original), 200);

  for (const method of ["POST", "DELETE"] as const) {
    const previous = await key.inputValue();
    // Simulate the clipboard completing only after the next change.
    await page.evaluate(() => {
      navigator.clipboard.writeText = () =>
        new Promise<void>((resolve) => {
          document.body.dataset.copyPending = "true";
          window.addEventListener("finish-copy", () => {
            delete document.body.dataset.copyPending;
            resolve();
          }, { once: true });
        });
    });
    await copy.press("Enter");
    assert.equal(await page.locator("body").getAttribute("data-copy-pending"), "true");
    const release = Promise.withResolvers<void>();
    await page.route(
      endpoint,
      async (route) => {
        await release.promise;
        const request = route.request();
        assert.equal(request.method(), method);
        const result = await agent[method](
          new Request(endpoint, { method, headers: request.headers() }),
        );
        assert.ok(result.ok);
        await route.abort();
      },
      { times: 1 },
    );
    try {
      await (method === "POST" ? create : revoke).press("Enter");
      await page
        .getByText(/Refreshing your collection|Revoking access/)
        .waitFor();
      assert.equal(await copy.count(), 0);
    } finally {
      release.resolve();
    }
    const warning = page.getByText(/Could not confirm/);
    await warning.waitFor();
    assert.equal(read(previous), 401);
    assert.equal(await key.count(), 0);
    await page.evaluate(() => window.dispatchEvent(new Event("finish-copy")));
    await page.evaluate(() => new Promise(requestAnimationFrame));
    assert.ok(await warning.isVisible());
    assert.ok(await revoke.isEnabled());
    await create.press("Enter");
    assert.equal(read(await key.inputValue()), 200);
  }
}
