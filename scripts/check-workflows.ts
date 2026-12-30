import { checkStylistPreview } from "./check-stylist-preview";
import type { DripResponse } from "@/types/drip";
import { checkSessionStatus } from "./check-session-status";
import assert from "node:assert/strict";
import test from "node:test";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { createInterface } from "node:readline";
import { chromium } from "playwright";
import { GET } from "@/app/api/drip/route";
import { POST } from "@/app/api/outfit/route";
import * as agent from "@/app/api/agent/drip/route";
import { syntheticBungie } from "@/lib/destiny/synthetic-guardian";
import { checkExportKey, delayKeyCopy } from "./check-export-key";

test(
  "synthetic collection, stylist and export",
  { timeout: 90000 },
  async (t) => {
    const server = spawn(
      process.execPath,
      [
        "node_modules/next/dist/bin/next",
        "start",
        "-H",
        "127.0.0.1",
        "-p",
        "0",
      ],
      { env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" } },
    );
    t.after(() => {
      server.kill();
    });
    server.stderr.pipe(process.stderr);
    let origin = "";
    for await (const line of createInterface({ input: server.stdout })) {
      const url = line.match(/http:\/\/127\.0\.0\.1:\d+/);
      if (url) {
        origin = url[0];
      }
      if (line.includes("Ready in")) {
        break;
      }
    }
    assert.ok(origin, "run npm run build before this check");
    const browser = await chromium.launch();
    t.after(() => browser.close());

    let member = "";
    let invalid = false;
    const session = () =>
      member
        ? {
            user: { name: member },
            destinyMembershipId: member,
            destinyMembershipType: 1,
            accessToken: "synthetic-access",
          }
        : null;
    t.mock.method(
      createRequire(import.meta.url)("next-auth/next"),
      "getServerSession",
      async () => session(),
    );
    t.mock.method(globalThis, "fetch", async (url: string) => {
      if (url === "https://api.openai.com/v1/responses") {
        const look = {
          name: "Frost",
          concept: "Winter",
          pieces: [{ slot: "helmet", ornament: invalid ? 999 : 0, shader: 0 }],
        };
        return Response.json({
          output: [
            { type: "message", content: [{ text: JSON.stringify(look) }] },
          ],
        });
      }
      return syntheticBungie(member)(url);
    });

    for (const width of [390, 1280]) {
      member = "";
      const page = await browser.newPage({
        viewport: { width, height: 900 },
        serviceWorkers: "block",
      });
      page.setDefaultTimeout(8000);
      const errors: string[] = [];
      page.on("pageerror", (err) => errors.push(err.message));
      let mode = "success";
      let release!: () => void;
      let started!: () => void;
      const held = new Promise<void>((resolve) => {
        release = resolve;
      });
      const pending = new Promise<void>((resolve) => {
        started = resolve;
      });
      let expected: DripResponse | undefined;
      await page.route("**/*", async (route) => {
        const request = route.request();
        const url = new URL(request.url());
        if (url.origin !== origin) {
          return route.abort();
        }
        if (url.pathname === "/api/auth/session") {
          return route.fulfill({ json: session() ?? {} });
        }
        const method = request.method();
        if (url.pathname === "/api/drip") {
          if (method !== "GET") {
            return route.fulfill({ status: 405 });
          }
          // Only the outage and empty equipment scenarios inject fixture data.
          if (mode === "failure") {
            return route.fulfill({
              status: 500,
              json: { error: "Fixture unavailable" },
            });
          }
          const response = await GET();
          const result = await response.json();
          if (!response.ok) {
            return route.fulfill({ status: response.status, json: result });
          }
          if (mode === "empty") {
            result.characterArmorDrip = [];
          }
          if (mode === "pending") {
            started();
            await held;
          } else {
            expected = result;
          }
          return route.fulfill({ status: response.status, json: result });
        }
        if (url.pathname === "/api/agent/drip") {
          if (method !== "POST" && method !== "DELETE") {
            return route.abort();
          }
          const response = await agent[method](
            new Request(url, { method, headers: request.headers() }),
          );
          return route.fulfill({
            status: response.status,
            json: await response.json(),
          });
        }
        if (url.pathname === "/api/outfit") {
          if (method !== "POST") {
            return route.fulfill({ status: 405 });
          }
          const body = request.postDataBuffer();
          const response = await POST(
            new Request(url, {
              method,
              headers: await request.allHeaders(),
              body: body && new Uint8Array(body),
            }),
          );
          return route.fulfill({
            status: response.status,
            json: await response.json(),
          });
        }
        if (url.pathname.startsWith("/api/")) {
          return route.abort();
        }
        return route.continue();
      });
      await Promise.all([
        page.waitForResponse((response) =>
          response.url().endsWith("/api/auth/session"),
        ),
        page.goto(origin),
      ]);
      const signedOutStatus = await page.evaluate(async () => {
        const response = await fetch("/api/drip");
        return response.status;
      });
      assert.equal(signedOutStatus, 401, "signed-out collection");
      assert.equal(await page.getByText("Cosmetic Manifest").count(), 0);
      member = "test";
      await checkSessionStatus(page);
      await page.reload();
      await page.getByText("Cosmetic Manifest").waitFor();
      // A byte body leaves Content-Type unset. The fixture must not supply JSON.
      const missingType = await page.evaluate(async () => {
        const response = await fetch("/api/outfit", {
          method: "POST",
          body: new TextEncoder().encode("{}"),
        });
        return response.status;
      });
      assert.equal(missingType, 415, "missing outfit Content-Type");
      await page.locator("summary").press("Enter");
      await checkExportKey(page);
      const grant = await page.getByLabel(/Export key · expires/).inputValue();
      const read = () =>
        agent.GET(
          new Request(origin + "/api/agent/drip", {
            headers: { Authorization: "Bearer " + grant },
          }),
        );
      assert.equal(read().status, 200);
      mode = "failure";
      await page.reload();
      await page.getByText("Fixture unavailable").waitFor();
      await page.locator("summary").press("Enter");
      await page.getByRole("button", { name: "Revoke access" }).press("Enter");
      await page.getByText("Agent access revoked.").waitFor();
      assert.equal(read().status, 401);
      mode = "empty";
      await page
        .getByRole("button", { name: "Retry collection" })
        .press("Enter");
      await page.getByText(/No equipped armor found/).waitFor();
      mode = "pending";
      await page.reload();
      await page.getByText(/Scanning Guardian/).waitFor();
      await pending;
      await page.locator("summary").press("Enter");
      await page
        .getByRole("button", { name: "Create or replace key" })
        .press("Enter");
      const finishCopy = await delayKeyCopy(page);
      member = "other";
      mode = "success";
      await page.evaluate(() =>
        document.dispatchEvent(new Event("visibilitychange")),
      );
      await page.getByText("Ranger", { exact: true }).first().waitFor();
      release();
      await finishCopy();
      assert.equal(await page.locator('details input[type="password"]').count(), 0);
      assert.equal(await page.getByText("Key copied.").count(), 0);
      const key = page.getByLabel("Provider API key");
      await key.fill("synthetic-provider");
      await page.getByLabel("Theme").fill("Ice");
      invalid = true;
      await page.getByLabel("Theme").press("Enter");
      await page.getByText(/Couldn't verify/).waitFor();
      invalid = false;
      await page
        .getByRole("button", { name: "Generate outfit" })
        .press("Enter");
      await page.locator("article").waitFor();
      assert.match(await page.locator("article").innerText(), /Owned/);
      await page.getByText(/Equip all five armor pieces/).waitFor();
      await page
        .getByRole("combobox", { name: "Provider" })
        .selectOption("OpenRouter");
      assert.equal(await key.inputValue(), "");
      assert.equal(await page.getByText("Scout", { exact: true }).count(), 0);
      const preview = await page.locator("pre").innerText();
      assert.doesNotMatch(preview, /synthetic-provider|synthetic-access/);
      assert.deepEqual(JSON.parse(preview), expected);
      const downloaded = page.waitForEvent("download");
      await page.getByRole("button", { name: "Download JSON" }).press("Enter");
      const file = await downloaded;
      assert.equal(file.suggestedFilename(), "drip-cosmetics.json");
      assert.deepEqual(
        JSON.parse(await readFile(await file.path(), "utf8")),
        expected,
      );
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width,
      );
      assert.ok(expected);
      await checkStylistPreview(page, expected);
      assert.deepEqual(errors, []);
      await page.close();
      t.diagnostic(width + "px passed");
    }
  },
);
