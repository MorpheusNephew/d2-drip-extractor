# Browser and components

- Keep Next.js entry files in their route directories. Put interactive behavior in focused client components. Keep new component-specific hooks in a nearby `hooks/` folder and colocate related tests. Follow the existing Tailwind and named barrel export conventions.
- Import browser-safe types from `@/types/drip`. Avoid importing the Bungie client or credential-bearing barrels into client code.
- Keep account data scoped to the active session. When changing loading behavior, check sign-out and account changes while a request is pending. Discard stale responses and clear previous account data before showing another collection.
- Distinguish session loading, signed out, collection loading, no results and request failure. Check a valid response with empty arrays as well as missing data. Give the player a clear recovery action.
- Use familiar Destiny terms. Keep owned ornaments and wishlist entries visually distinct. Use the server's eligibility results instead of recalculating them in a card.

## Browser checks

Check the affected component and the full page at narrow and wide widths. Try long armor names, missing icons and a large collection. Check keyboard focus, accessible control names, status feedback and overflow.

For export changes, use a synthetic collection. Activate **Download JSON** with the keyboard, parse `drip-cosmetics.json` and compare its contents with the preview and API response. A success label alone cannot verify a download. Keep screenshots and recordings private.

## Organize components

Give each component its own kebab-case folder and matching implementation filename. Export it by name through the folder's `index.ts`. Keep Next.js route entries in their required locations.

- Keep component files focused on rendering. Extract React hooks, session access, state, effects and workflow handlers into named custom hooks, including simple form state. Components call the custom hooks and bind their results to the UI.
- Keep component-specific hooks in that component’s `hooks/` folder. Put shared hooks in the nearest shared parent’s `hooks/` folder, such as `components/hooks/` for session access. Colocate tests with the code under test.
- Give each `hooks/` folder an `index.ts` with explicit named exports. Import private hooks from `./hooks` and keep them out of public component barrels.
- Put component styles in a matching `.module.css` file beside the component. Use descriptive local class names in JSX. Use CSS or Tailwind via `@reference` and `@apply` inside the module. Use data attributes for visual variants. Keep document styles and shared theme values in `app/globals.css`.
- Split independent responsibilities such as credential management and outfit presentation. Keep request functions outside rendering code and pure domain transformations in `lib/`.
