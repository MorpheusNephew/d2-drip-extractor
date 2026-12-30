# Design looks with your local agent

Run `npm ci` in the trusted checkout. Use a reachable app with a [prepared Atelier catalog](fashion.md). The agent already running in your terminal chooses the looks, so no extra AI provider key is needed. Use an agent you trust with cosmetic names and hashes. Its normal model privacy and billing terms still apply.

- **File** — Keep the downloaded JSON outside the repository. Provide its path and the app origin. Only the public catalog is fetched during validation.
- **Snapshot** — Configure [agent access](../README.md#connect-an-external-agent) with DRIP_URL and DRIP_KEY before launching the agent. The CLI sends the key only to the configured snapshot endpoint. Use HTTPS or loopback HTTP and never paste a key into a prompt.

## Example session

> $style-guardian Give my Hunter three arctic scout looks using my downloaded ~/Downloads/drip-cosmetics.json and http://localhost:3152. Keep the equipped exotic helmet and use the feminine body.

The agent checks your equipped helmet, chooses three distinct combinations and returns names, reasons, five-slot breakdowns and clickable Atelier links. For example, a synthetic “Ice Patrol” might keep the helmet silhouette, use original fabrics and apply Snow to the gauntlets for a pale accent. The links reveal selected gear and body to anyone you share them with. They do not change equipment.

## Other harnesses

From the project root, list compatible choices with either command.

```sh
node --import tsx scripts/style.ts --class Hunter --body feminine --file "$HOME/Downloads/drip-cosmetics.json" --origin http://localhost:3152
node --import tsx scripts/style.ts --class Hunter --body feminine
```

Omit `--class` to list classes. For multiple Hunters, ask the player which armor summary matches, then pass `--character 1` for the first Hunter. Use `--count 1` for one look or omit it for three. Add `--exclude 123,456` to remove specific cosmetic item hashes. All equipped armor is locked. A different base requires equipping it and refreshing the source. The export omits body type and current plugs. An unspecified body defaults to masculine.

Repeat the identical command with `--resolve` and send JSON on standard input. Substitute the returned revision, actual slot order and choices. This synthetic example assumes a single requested look and shader index 0. Use the explicit indexes even after exclusions. Ornament indexes are per slot, shader indexes are shared, and -1 means original.

```json
{
  "revision": "replace-with-returned-revision",
  "looks": [{
    "name": "Ice Patrol",
    "concept": "Pale gauntlets frame the dark original helmet.",
    "pieces": [
      {"slot":"helmet","ornament":-1,"shader":-1},
      {"slot":"gauntlets","ornament":-1,"shader":0},
      {"slot":"chest","ornament":-1,"shader":-1},
      {"slot":"legs","ornament":-1,"shader":-1},
      {"slot":"classItem","ornament":-1,"shader":-1}
    ]
  }]
}
```

Use each returned `url` unchanged with the resolved breakdown. Relay `bodyNote` and explain any `shortfall`. Reject duplicate recipes and try alternative combinations before returning fewer looks.

If access expires, create a replacement key, update the secret and restart the agent. For connection failures check the server, scheme and port from the agent machine. For malformed JSON download a fresh export or correct the proposed JSON. If the revision changes, list again before selecting. Refresh stale catalogs and choose supported items. Never substitute gear silently.
