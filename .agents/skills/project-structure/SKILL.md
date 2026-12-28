---
name: project-structure
description: Locate the D2 owner of a component, hook, CSS Module, API handler, outfit rule or export field. Use when adding or moving code in this checkout.
---

# Where D2 code belongs

Start with the [D2 organization rules](../../../AGENTS.md#code-organization). Trace the requested behavior to its existing owner. Confirm paths against this checkout and give the caller, file and import direction for each placement decision.

## Collection and export

- [DripClient](../../../components/drip-client/drip-client.tsx) reads the active Guardian. [useCollection](../../../components/drip-client/collection/hooks/use-collection.ts) owns collection requests. Keep session-dependent loading and stale response handling there.
- [GET /api/drip](../../../app/api/drip/route.ts) resolves the membership. Put Bungie transport in `lib/bungie/`, definition lookups in [manifest.ts](../../../lib/destiny/manifest.ts) and ownership, wishlist and slot eligibility in [cosmetics.ts](../../../lib/destiny/cosmetics.ts). Armor cards render those decisions.
- For an exported field follow [DripResponse](../../../types/drip.ts) through the API, collection view and [download hook](../../../components/drip/data-export/hooks/use-data-export.ts). Keep snapshot issuance and revocation in [app/api/agent/drip](../../../app/api/agent/drip/route.ts). Use the [Destiny fixture](../../../lib/destiny/AGENTS.md#check-a-small-synthetic-collection) to check the actual JSON.

## Outfit preferences and rendering

- Put controls in [outfit-stylist.tsx](../../../components/drip/outfit-stylist/outfit-stylist.tsx) and styles in [outfit-stylist.module.css](../../../components/drip/outfit-stylist/outfit-stylist.module.css). Extend [useOutfit](../../../components/drip/outfit-stylist/hooks/use-outfit.ts) for generation state. For independent behavior follow the [private hook example](../../../docs/workflows/README.md#example-add-outfit-preferences).
- Keep the view’s named export in its folder’s `index.ts` and hook exports in `hooks/index.ts`. For behavior shared by Header and DripClient, follow [useGuardianSession](../../../components/hooks/use-guardian-session.ts). See the [component rules](../../../components/AGENTS.md).
- [lib/destiny/outfit.ts](../../../lib/destiny/outfit.ts) builds the browser-safe catalog and resolves selections. [catalog.ts](../../../app/api/outfit/catalog.ts) checks incoming catalog data. Keep provider calls in [provider.ts](../../../app/api/outfit/provider.ts) behind the [outfit route](../../../app/api/outfit/route.ts). Never re-export provider or credential-bearing code from a client barrel. Follow the [API rules](../../../app/api/AGENTS.md) for session or key changes.
