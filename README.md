# Skyblock Calculator (sbcalc)

Web app for calculating Hypixel Skyblock item recipes, forge times, and base material requirements. Built with Next.js and TypeScript.

Live site: https://sbcalc.net

## Features

- Recipe tree view for crafting chains
- Base material requirements calculator
- Forge time calculation
- Fast item search
- Quantity multiplier

## Tech stack

- Next.js 15, React 19, TypeScript
- Tailwind CSS, shadcn/ui
- Turbo (monorepo), pnpm
- Custom NEU data processor

## Repository layout

- `apps/web/` – Next.js app
- `packages/ui/` – shared UI components
- `packages/neu-recipe-processor/` – pulls and processes NEU data
- `packages/eslint-config/` – shared ESLint config
- `packages/typescript-config/` – shared TS config

## Getting started

Prerequisites:

- Node.js 20+
- pnpm 10+

Install:

```bash
pnpm install
```

### Optional SkyBlock profile lookup

Set `HYPIXEL_API_KEY` in `apps/web/.env.local` or the server environment and restart the app. Keep the key server-side. Get a development key from the [Hypixel Developer Dashboard](https://developer.hypixel.net/).

Enter a Minecraft username, choose a profile and enable **Missing only** to see the remaining quantities. Choose **Make parts** to use owned components before expanding the remaining recipes, or **Buy parts** to list direct ingredients. The requested quantity is the number of new items to craft. An **Owned** entry replaces the profile total for that item until cleared, the profile changes or the page reloads. It counts available inventory, Ender chest, backpack and sack data once across combined recipes. Enable Inventory API access in SkyBlock to share storage. Profile data can take a minute to refresh.

The texture pack generator also reads the bitmap font providers and embeds their sprite sheets in `apps/web/data/skyblock-font.json`. Search and plain text labels omit private glyphs.

### Development

```bash
pnpm dev
```

Other commands:

```bash
pnpm build    # build all packages
pnpm lint     # lint all packages
pnpm format   # format with Prettier
```

The web app runs at http://localhost:3000.

## Data

This project uses item and recipe data from the NotEnoughUpdates (NEU) repository: https://github.com/NotEnoughUpdates/NotEnoughUpdates-REPO

To refresh data and reclone the NEU repo:

```bash
# from repo root
pnpm run build:clean:neu

# or for a clean web build with fresh data
pnpm --filter sbcalc-web run build:clean
```

Regular dev/build scripts in `apps/web` will generate data as part of the run.
They also clone or update the `26.2` branch of Hypixel's official SkyBlock
resource pack and generate `apps/web/public/hypixel.cats`. The daily data
workflow commits changes from both upstream repositories.

## Contributing

Contributions are welcome. See CONTRIBUTING.md for guidelines.

## License

MIT

## Acknowledgments

- NotEnoughUpdates for item and recipe data
- shadcn/ui for UI components
