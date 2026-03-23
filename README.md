# Astrofox

Retro gaming frontend that lets you browse, search, and download ROMs from Vimm's Lair. Built with Next.js, TypeScript, and Bun.

Part of the [RetroFox](https://github.com/lakotafox/retrofox) ecosystem — a 3D game launcher with an integrated game store.

## What It Does

- Browse 35,000+ games across 30+ retro consoles
- Download ROMs directly (proxied through Vimm's Lair CDN)
- View box art with automatic libretro thumbnail fallback
- Read original game manuals
- Manage your ROM library with cover art
- Check emulator setup status per console

## Quick Start

```bash
bun install
bun run dev --port 3001
```

> **Note:** If Vimm's SSL cert acts up, prefix with `NODE_TLS_REJECT_UNAUTHORIZED=0`

## Part of RetroFox

Astrofox is designed to run inside [RetroFox](https://github.com/lakotafox/retrofox) (an Electron + Three.js 3D game launcher). RetroFox embeds Astrofox as a WebContentsView — one app, two modes:

1. **3D Launcher** — browse consoles in a Three.js scene, launch games
2. **Store** — Astrofox pages for downloading and managing games

To install everything together, use the [RetroFox installer](https://github.com/lakotafox/retrofox-setup):

```bash
npx lakotafox/retrofox-setup
```

## Project Structure

```
src/
  app/
    vault/            Game browsing (console picker, game lists, detail pages)
    library/          Your ROM collection with cover art management
    emulation/        Emulator setup guide and status
    manuals/          Game manual viewer
    api/
      download/       Proxies ROM downloads from Vimm
      image/          Proxies box art (Vimm + libretro fallback)
      library/        Scans ~/ROMs/ for your collection
      add-to-retrofox/ Downloads + extracts games to ROM folders
  lib/
    games.ts          Data layer — loads JSON catalogs, grouping, variants
    readiness.ts      Cross-platform emulator/BIOS/core detection
    emulators.ts      Emulator configs, BIOS data, ROM format info
    retrofox.ts       ROM folder management, cover art, Vimm download
  components/         UI components (ConsoleGrid, GameGrid, DownloadPanel, etc.)
scripts/
  scrape-system.ts    Scrapes game catalogs from Vimm's Lair
data/
  *.json              Game catalogs (PS2, GameCube, N64, SNES, NES, Xbox, etc.)
```

## Supported Consoles

PS2, PS1, PS3, GameCube, Wii, Switch, N64, NDS, 3DS, GB, GBC, GBA, NES, SNES, Dreamcast, Xbox, Xbox 360, Atari 2600, and more.

## Related Repos

| Repo | Description |
|------|-------------|
| [retrofox](https://github.com/lakotafox/retrofox) | 3D Electron game launcher |
| [retrofox-setup](https://github.com/lakotafox/retrofox-setup) | CLI installer (RPG wizard intro) |
| [retrofox-bundle](https://github.com/lakotafox/retrofox-bundle) | Combined bundle for the installer |

## License

ISC
