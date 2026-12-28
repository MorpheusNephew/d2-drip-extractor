---
name: validate-workflows
description: Run or diagnose the D2 synthetic Guardian tests and production browser journey. Use for collection, auth, outfit, JSON export or agent regressions.
---

# D2 synthetic validation

Read the [validation guide](../../../docs/workflows/validation.md) and relevant nested instructions. For a plan only, list checks without running them. For a run use an isolated checkout and synthetic inputs. Stop if local secrets, active servers or shared build output could affect the run.

1. Record revision, pending changes, Node version and expected result. Follow the guide’s npm and Chromium setup, lint, type check and tests. Rebuild before `npm run check:workflows`. Check both browser widths.
2. Contrast eligible armor with wishlist, wrong-class and exotic options. Verify account switching during a pending request, invalid outfit recovery, key clearing and equality of the keyboard download, preview and API. Use the unit suite for snapshot isolation, rotation, expiry and revocation.
3. For visible changes follow [browser checks](../../../components/AGENTS.md#browser-checks). Keep captures private and inspect playback. Report real handlers, injected responses, failures and omitted checks. Do not claim live Bungie, provider or hosted coverage. Rerun the failing case and a valid control after a fix.
