# Verify a synthetic Guardian

Use a clean checkout containing the collection, styling and agent features (#4–#7) and this check. Run from the root with Node 22.14+ or 24 LTS and npm. Use a disposable environment without local credentials or a running Next process in this checkout. Installing Chromium and building require access to package, browser and font downloads.

```sh
git rev-parse HEAD
git status --short --untracked-files=all
npm ci
npx playwright install chromium --only-shell
npm run lint
npx tsc --noEmit
npm test
npm run build
npm run check:workflows
```

Rebuild after source changes. The last command starts a production server on a free loopback port, launches Chromium and stops both on completion. It does not require OAuth credentials or AI billing. Run both test commands for full coverage.

| Check | Real behavior under test | Controlled inputs and limits |
|---|---|---|
| `npm test` | Extraction, slot availability, index validation, provider request shaping, collection GET and snapshot GET/POST/DELETE including rotation, expiry, two memberships and management denial | Synthetic HTTP responses and server sessions, simulated time. Snapshot storage lives in the test process. |
| `npm run check:workflows` | Production UI at 390 and 1280 px. Signed out, revocation during a collection error and keyboard retry, empty equipment, loading, account switch with an outstanding request, invalid outfit and successful keyboard retry, provider switch, downloaded file and preview equality | Playwright intercepts browser API traffic and invokes the real collection, agent and outfit handlers in the test process. Session, Bungie and AI are fixtures. The failure and empty states are injected. No live OAuth, deployed API routing or actual shader rendering is verified. |

The synthetic Hunter should offer Owned on the legendary helmet, exclude Wishlist and Titan, and reserve Exclusive for the exotic. The second membership shows Ranger even after the delayed Scout request completes. An invalid choice must show an error. A valid retry yields Owned and changing provider clears the key. The JSON file must match both the preview and the collection response.

For a visual change inspect focus order, overflow, long item names and missing icons on both layouts. Check that an export key alone cannot make management requests outside the browser. Record the base, HEAD, pending patch identity, Node version, commands, expected and observed outcomes, substituted services and gaps. Keep recordings and snapshots private. Never paste keys, headers or account data into a report. If a step fails, save the first failing assertion, correct the cause, rebuild and rerun both the failing case and a neighboring success.

## Stylist preview

The single-helmet result should retain its breakdown and explain how to complete the outfit. The final browser scenario injects a five-piece collection, resolves synthetic choices with the real outfit resolver and replaces the Atelier catalog and destination. Check that missing gear leaves the breakdown intact, retry restores the link without another generation, body selection updates the recipe and Enter opens a new tab. Regeneration must replace the recipe and sign-out must remove it. This check stops at the new tab’s URL. Use the [fashion checks](../fashion.md) for rendering.

## Render the agent and stylist links

Use a dedicated checkout with the [Atelier catalog prepared](../fashion.md#run-locally), Chromium installed as above and port 3155 free. The browser needs access to Bungie’s public geometry and texture assets. Run the production app without live account or provider credentials.

```sh
npm run build
NEXTAUTH_URL=http://127.0.0.1:3155 NEXTAUTH_SECRET=synthetic-local-only npm start -- --hostname 127.0.0.1 --port 3155
```

Run `npm run check:atelier-links` in another terminal in the same checkout, then stop the app. The check uses a temporary loopback proxy, synthetic Hunter export, simulated snapshot and session, deterministic agent selections and an intercepted provider result passed through the outfit resolver. It requires no paid generation.

Expect three distinct links identical across file and snapshot modes. The test rejects an expired key, incompatible choice and missing catalog item before retrying. At 390 and 1280 px it opens all three links and the stylist action, waits for WebGL readiness, compares exported JSON against exact expected hashes and reloads a named outfit. It checks the chosen gear and body, including the locked exotic and two shaders with identical fixture names. It does not measure shader fidelity. If the prepared catalog drops a fixture hash, verify a replacement’s slot, class, tier and renderability before updating the fixture.
