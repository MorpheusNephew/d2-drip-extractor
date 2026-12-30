# D2 Drip Extractor

A Next.js web application that extracts your Destiny 2 cosmetic collection (armor, shaders, ornaments) into an AI-readable JSON format. Use this data to generate outfit combinations with AI or analyze your fashion game collection.

## Overview

The D2 Drip Extractor integrates with the Bungie API to fetch comprehensive cosmetic data from your Destiny 2 account, including:

- **Shaders**: All owned shader cosmetics
- **Universal Ornaments (Transmog)**: Both owned and wishlist ornaments that can be applied to any eligible legendary armor
- **Armor-Specific Ornaments**: Exotic and set-specific ornaments unlocked in your collection
- **Armor Collection**: All legendary and exotic armor pieces from your Collections
- **Character Loadouts**: Currently equipped armor for each character with available ornament options

## Features

- 🔐 **Secure Authentication**: OAuth integration with Bungie.net via NextAuth
- 📊 **Comprehensive Data Extraction**: Pulls from Destiny 2 manifest and player profile data
- 💾 **Downloadable JSON**: Export your complete cosmetic inventory in a structured format
- 🎨 **Visual Preview**: Browse your collection with icons and detailed breakdowns
- 🤖 **AI-Ready Format**: Structured data perfect for use with AI tools to generate fashion combinations
- ⚡ **Real-Time Data**: Fetches the latest state of your account directly from Bungie servers

## Tech Stack

- **Framework**: [Next.js 16](https://nextjs.org) (App Router)
- **Authentication**: [NextAuth.js](https://next-auth.js.org/) with Bungie OAuth
- **API Integration**: [Bungie.net API](https://bungie-net.github.io/multi/index.html)
- **Styling**: Colocated CSS Modules with [Tailwind CSS](https://tailwindcss.com/)
- **Language**: TypeScript

## Getting Started

### Prerequisites

- Node.js 22.14+ or 24 LTS and npm, matching the [validation guide](docs/workflows/validation.md)
- A Bungie.net Developer account with an OAuth application configured
- Your Bungie API Key and OAuth credentials

### Installation

1. Clone the repository:

```bash
git clone https://github.com/MorpheusNephew/d2-drip-extractor.git
cd d2-drip-extractor
```

2. Install dependencies:

```bash
npm ci
```

3. Create an OAuth application in [Bungie.net Applications](https://www.bungie.net/en/Application). Choose a row below. Register its callback URL and use the same origin for the browser and `NEXTAUTH_URL`. If you change the port or deploy elsewhere, update all three together.

| Command | Browser and `NEXTAUTH_URL` | Bungie OAuth callback |
| --- | --- | --- |
| `npm run dev` | `http://localhost:3000` | `http://localhost:3000/api/auth/callback/bungie` |
| `npm run dev-https` | `https://localhost:3000` | `https://localhost:3000/api/auth/callback/bungie` |

4. Create a private `.env.local` file. Replace the placeholders with your application credentials and a session secret. This example uses HTTP. For HTTPS, set `NEXTAUTH_URL=https://localhost:3000` instead.

```env
BUNGIE_API_KEY=your_bungie_api_key
BUNGIE_CLIENT_ID=your_oauth_client_id
BUNGIE_SECRET=your_oauth_client_secret
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your_nextauth_secret
```

5. Run the command in your chosen row and open the matching browser URL. Restart the server after changing `.env.local`.

## How It Works

1. **Authentication**: Users authenticate via Bungie OAuth to grant access to their Destiny 2 account
2. **Manifest Loading**: The app downloads the latest Destiny 2 manifest definitions (inventory items, collectibles)
3. **Profile Fetching**: Retrieves player profile data including collectibles, character equipment, and inventory
4. **Data Processing**: Processes and categorizes cosmetics by type, class, and ownership status
5. **JSON Export**: Presents data in a structured format ready for download or AI consumption

## Data Structure

The exported JSON includes:

```typescript
{
  shaders: OwnedShader[],
  universalOrnamentsByClass: {
    hunter: OwnedArmorOrnament[],
    titan: OwnedArmorOrnament[],
    warlock: OwnedArmorOrnament[]
  },
  wishlistUniversalOrnamentsByClass: { /* same structure */ },
  armorSpecificOrnamentsByClass: { /* same structure */ },
  ownedArmorByClass: { /* armor items by class */ },
  ownedExoticArmor: OwnedArmorItem[],
  characterArmorDrip: CharacterArmorDrip[]
}
```

## Outfit stylist

After signing in, choose OpenAI or OpenRouter, enter your own API key and choose a model that supports the Responses API with strict structured outputs. Select your Guardian, describe a theme such as “a winter scout with rust-red accents” and select **Generate outfit**. Try another look or edit the theme to refine it. Apply the pieces manually in Destiny 2.

Use a trusted instance over HTTPS or localhost. The browser holds the provider key until you clear it, switch providers or leave the page. The app server forwards it with the request and does not save it. Keep request bodies and authorization headers out of hosting logs. Your provider receives the theme, class, equipped armor names, slot labels and eligible cosmetic names. Provider billing and data policies apply. Suggestions use names and collection data, so preview colors and compatibility in game.

## Scripts

- `npm run dev` - Start development server
- `npm run dev-https` - Start development server with HTTPS
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

- `npm test` - Run synthetic regression checks
- `npm run check:workflows` - [Check synthetic Guardian workflows in Chromium](docs/workflows/validation.md) after a production build

## Connect an external agent
[Generate owned looks and Atelier links with a local agent](docs/style-guardian.md).

Use a trusted agent to read a snapshot of your collection. Anyone with the key can download the [full export](#data-structure), including character IDs, equipment, owned cosmetics and wishlist items. The key cannot change your loadout. Check where your agent sends data before granting access.

**Prefer a file?** Choose **Download JSON** and give your agent private access to `drip-cosmetics.json`. Download it again when your collection changes. Neither export method requires an AI key. The built-in [Outfit stylist](#outfit-stylist) requires its own OpenAI or OpenRouter key. Your external agent may have its own billing or sign-in.

### Set up the connection

1. Follow [Installation](#installation), run `npm run dev` and leave the server running. Open `http://localhost:3000` and sign in with Bungie. For a custom port, use e.g. `npm run dev -- --port 3154` and match the browser, callback and `NEXTAUTH_URL` to that port.
2. Set **DRIP_URL** to the trusted app origin reachable from the agent, including scheme and port, e.g. `http://localhost:3154`. Omit paths like `/fashion`, share fragments and `/api/agent/drip`. The client appends that endpoint. Inside a container or remote session, localhost means the agent’s own machine or container. Use a trusted HTTPS origin reachable there, or use the file option.
3. Expand **Connect an external agent** → **Create or replace key** → **Copy export key**. This fetches a fresh snapshot. **DRIP_KEY** is its read-only credential, separate from Bungie and AI provider credentials. Never put it in a prompt, URL, screenshot, shell command history, log or repository.
4. Configure both variables in your agent launcher, mapping the key from its secret store. Alternatively, open a second macOS Terminal window with zsh, adjust the origin below and paste the key only at the hidden prompt.

```zsh
export DRIP_URL=http://localhost:3000
read -rs 'DRIP_KEY?Paste export key and press Return: ' && export DRIP_KEY
```

### Check access

Verify the origin before sending a key. Run this in the same terminal with shell tracing off. It sends the key through standard input, discards the response body and prints the HTTP status. It does not follow redirects.

```zsh
if [[ -n "$DRIP_URL" && -n "$DRIP_KEY" ]]; then
  printf 'Authorization: Bearer %s\n' "$DRIP_KEY" |
    curl -q --silent --show-error --max-time 10 --header @- \
      --output /dev/null --write-out 'HTTP %{http_code}\n' "$DRIP_URL/api/agent/drip"
else
  echo 'Set both DRIP_URL and DRIP_KEY first.'
fi
```

- **HTTP 200** means the endpoint accepted the key. Launch your agent from this terminal (for example, run `codex`), or restart it with both variables available. An already running agent won’t inherit shell changes. Ask it to read `GET /api/agent/drip` with Bearer authentication and suggest a winter scout look using only owned items, excluding wishlist entries.
- **Missing variables** — check the agent’s environment settings and restart it from the configured shell.
- **HTTP 401 or stale gear** — create a replacement key, update the agent secret and restart the agent. Each membership has one active snapshot. It stays fixed until replaced and expires after one hour. Replacement invalidates the old key.
- **Redirect or 404** — verify the scheme, host and port and remove paths. If you sent a key to the wrong server, revoke it immediately.
- **Connection refused** — check the server is running and reachable from the agent. After a server restart or development reload, you may need a new key.

### Disconnect

Signing out leaves access active. Select **Revoke access** in the same panel, stop your agent, delete the secret from its settings and run `unset DRIP_KEY DRIP_URL` in the terminal. Revocation cannot erase copies already downloaded.

The snapshot and key digest live in one Node.js process. Multi-instance or serverless deployments need shared storage with expiration and atomic rotation before enabling agent access.

## Use Cases

- **AI Fashion Generation**: Feed your cosmetic data to AI models to generate outfit combinations
- **Collection Tracking**: Keep track of which ornaments and shaders you own
- **Loadout Planning**: See which ornaments are available for your currently equipped armor
- **Data Analysis**: Analyze your collection patterns and completion rates

## Contributing

Contributions are welcome! Please feel free to submit issues or pull requests.

## License

This project is private and not licensed for public use.

## Acknowledgments

- Built with the [Bungie.net API](https://bungie-net.github.io/multi/index.html)
- Uses [bungie-api-ts](https://github.com/DestinyItemManager/bungie-api-ts) for type-safe API interactions
- Inspired by the Destiny 2 fashion and build-crafting community

## Guardian fashion preview

Open [/fashion](http://localhost:3049/fashion) for the anonymous 3D studio. See the [catalog setup, deployment and rendering notes](docs/fashion.md) before first use.
