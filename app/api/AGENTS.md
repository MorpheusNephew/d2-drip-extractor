# API and authentication

- Trace session changes through the NextAuth callbacks in `auth.ts`, the declarations in `types/next-auth.d.ts` and the consuming handlers. Check initial sign-in, expiration, refresh failure and sign-out when changing token handling.
- Keep handlers focused on authentication, input checks, orchestration and HTTP responses. Use `lib/bungie/` for transport and `lib/destiny/` for collection rules.
- Derive the drip membership ID and type from the authenticated session. Check for missing values explicitly. Keep personalized responses out of shared caches.
- For the catch-all proxy, validate the requested path and query against the intended Bungie operation. Keep the upstream origin fixed and verify account access before forwarding credentials.
- Check upstream HTTP status and Bungie error responses before consuming data. Return actionable, sanitized errors. Keep tokens, headers, raw profiles and secrets out of logs and error bodies. Avoid expanding what the browser session exposes.

## Route checks

For `GET /api/drip`, verify 401 without a session, 400 with incomplete Bungie session data, 200 with a valid synthetic collection and 500 for extraction failure. Confirm rejected requests never start extraction. Check two distinct synthetic memberships for isolation. When changing the response, follow it through the browser and JSON download.

For proxy changes, check unauthenticated access, a supported request with query parameters, rejected input and upstream failure separately.

## Organization

Keep HTTP method exports in `route.ts`. Move substantial validation, provider adapters and storage logic into focused sibling files with colocated tests. Keep request authentication and error mapping visible in the handler. Never persist or log user-supplied AI credentials. Keep provider keys separate from read-only export keys.
