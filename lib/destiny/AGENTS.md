# Destiny data and export correctness

- Use `manifest.ts` for definition lookups and `cosmetics.ts` for joining them to the player's profile and equipment. A manifest entry alone does not establish ownership. Check the relevant collectible state flags and keep wishlist entries separate from unlocked items.
- Keep item hashes, collectible hashes and plug set hashes distinct. Manifest JSON keys become numeric map keys. Preserve character IDs as strings and handle unknown classes, missing definitions and incomplete equipment explicitly.
- Match universal ornaments by class and slot. Check armor-specific applicability against the base item hash. Preserve the distinction between collected armor and currently equipped pieces.
- Trace contract changes through `OwnedCosmeticsResult`, `DripResponse` in `types/drip.ts`, the API, rendering, download and README. Prefer shared browser-safe types when touching duplicate definitions. Call out incompatible export changes explicitly.

## Check a small synthetic collection

Use a fixture with one equipped helmet, an owned matching ornament, a wishlist ornament, a different class or slot and an armor-specific ornament for another base item. Verify the expected item hashes in each collection and the equipped slot's available lists. Confirm wishlist and incompatible items stay out of those lists.

Repeat with a missing definition and an empty equipment set. Check that unrelated valid items survive and that a failed profile fetch cannot masquerade as a successful empty collection. Record the expected and observed results.
