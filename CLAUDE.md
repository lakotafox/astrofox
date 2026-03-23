# Astrofox

Retro gaming frontend/hub built with Next.js + TypeScript + Bun. Acts as a UI layer over Vimm's Lair (vimm.net) — we scrape game catalogs and proxy downloads, but don't host any game files ourselves.

## Stack
- **Next.js** (App Router) + TypeScript
- **Bun** as runtime and package manager
- **NES.css** for retro styling
- Data stored as flat JSON files in `data/`

## Dev Server
- Must start with `NODE_TLS_REJECT_UNAUTHORIZED=0 bun run dev --port 3001`
- The TLS env var is required because Vimm's SSL cert is intermittently invalid
- Without it, image/download proxies fail for some requests

## Project Structure
```
src/
  app/
    vault/                    # Main game browsing area
      page.tsx                # Console picker (ConsoleGrid)
      [system]/page.tsx       # Game list for a system (uses getGroupedGamesBySystem)
      [system]/[id]/page.tsx  # Game detail + download (region picker if variants exist)
    api/
      download/route.ts       # Proxies downloads from dl3.vimm.net (requires Referer header)
      image/route.ts          # Proxies box art with libretro thumbnail fallback
  lib/
    games.ts                  # Data layer — loads JSON, grouping, variant lookup
    manuals.ts                # Manual/instruction booklet data
  components/
    ConsoleGrid.tsx           # Console listing — greyed out if no data (activeSystems set)
    GameGrid.tsx              # Zoomable game list with box art
    DownloadPanel.tsx         # Download button with format picker (7z/CSO/etc)
    GameInfoPanel.tsx         # Game metadata display
scripts/
  scrape-system.ts            # Main scraper — fetches all games for a system from Vimm
  scrape-test.ts              # Test scraper (GameCube letter A)
data/
  ps2.json                    # 1555 games (USA only currently, all-region scrape pending)
  snes.json                   # 754 games
  gamecube.json               # 530 games
  n64.json                    # 295 games
  manuals-*.json              # Manual/instruction booklet metadata
```

## Vimm Scraping

### How it works
1. **Listing pages**: `vimm.net/vault/PS2/A` returns game links for a letter section
2. **Detail pages**: `vimm.net/vault/{id}` has `const media=[...]` inline JS with mediaId, serial, hashes, sizes
3. **Downloads**: `dl3.vimm.net/?mediaId={id}&alt={0|1|2}` — alt=0 is .7z, alt=1 is CSO, alt=2 is second alt format
4. **Images**: `dl.vimm.net/image.php?type=box&id={id}` and `type=screen`

### Region filtering
- Vimm defaults to USA + World regions only
- To get all regions, submit `GET /vault/?action=filters&countries[]=1&...&countries[]=41` to set a cookie
- The scraper does this automatically unless `--usa-only` is passed
- Each regional variant has a **separate vault ID** (e.g., "Final Fantasy X" has different IDs for USA, Japan, Europe)

### Running the scraper
```bash
bun run scripts/scrape-system.ts PS2           # all regions, full scrape
bun run scripts/scrape-system.ts PS2 M         # resume from letter M
bun run scripts/scrape-system.ts PS2 --usa-only # USA only
```
- Delay: 1.2s between requests to avoid rate limiting
- Saves progress after each letter section — safe to interrupt and resume
- Skips already-scraped IDs on resume

### Game grouping
- Multiple vault entries with the same name (different regions) are grouped in the UI
- `getGroupedGamesBySystem()` returns deduplicated list, USA variant preferred as primary
- `getGameWithVariants()` returns a game + all its regional siblings
- Detail page shows a region picker when variants exist

## Image proxy & libretro fallback
- `api/image/route.ts` tries Vimm first, falls back to libretro thumbnails for box art
- Libretro URL: `https://thumbnails.libretro.com/{System}/Named_Boxarts/{Name} ({Region}).png`
- Name conversion: Vimm uses `:` (e.g. "007: Agent Under Fire"), libretro uses ` -` ("007 - Agent Under Fire")
- System slug mapping in `LIBRETRO_SYSTEMS` constant (e.g. "NES" → "Nintendo - Nintendo Entertainment System")
- Fallback triggers when: Vimm returns 500, tiny placeholder (<1000 bytes), or network error
- Tries multiple region variants: USA → "USA", "USA, Europe", "World"
- `X-Image-Source` response header indicates which source served the image

## Key patterns
- `loadGames()` in `games.ts` excludes `manuals-*.json` files
- `ConsoleGrid.tsx` has an `activeSystems` set — add slug there when scraping a new console
- Download proxy sets `Referer: https://vimm.net/` header (required by Vimm's CDN)

## Vimm game counts (as of 2026-03-08)
| System | Vimm total media | Our scraped |
|--------|-----------------|-------------|
| SNES | 4,099 | 754 (USA) |
| N64 | 1,153 | 295 (USA) |
| GameCube | 2,019 | 530 (USA) |
| PS2 | 11,747 | 5,342 (all regions) |
| NES | — | scraped (all regions) |
| Xbox | — | scraped (all regions) |
| Xbox 360 | — | 2,983 (all regions) |
| GBA | — | scraping in progress |

---

## RetroFox — 3D Game Launcher (Electron)

**Location:** `/Users/khabefox/Projects/game-launcher-3d/`
**Stack:** Electron 40 + Three.js + vanilla JS
**Run:** `cd ~/Projects/game-launcher-3d && npm start`

### What RetroFox Is
A 3D desktop game launcher that displays console models in a Three.js scene, lets you browse ROMs in a carousel with cover art, and launches games in the correct emulator. Ties into Astrofox's game catalog for downloads/metadata.

### Current State (2026-03-09)
19 consoles defined in `renderer.js`. Launch commands in `main.js`.

### Consoles — Working (have emulator + ROMs)
| Console | ID | Emulator | Model | ROMs |
|---------|----|----------|-------|------|
| PlayStation 2 | ps2 | PCSX2 (standalone) | ps2.glb | 25 |
| GameCube | gc | Dolphin (standalone) | gamecube.glb | 7 |
| Nintendo Wii | wii | Dolphin (standalone) | wii.glb | 3 |
| Nintendo Switch | switch | Ryujinx (standalone) | switch.glb | 4 |
| Nintendo DS | nds | RetroArch (melonDS) | nds.glb | 1 |

### Consoles — Emulator Ready (need ROMs)
| Console | ID | Emulator | Model | Core? |
|---------|----|----------|-------|-------|
| PlayStation 3 | ps3 | RPCS3 (standalone) | NEED | — |
| Nintendo 64 | n64 | RetroArch (mupen64plus) | n64.glb | Yes |
| PlayStation 1 | psx | RetroArch (need Beetle PSX) | ps1.glb | No |

### Consoles — Need Cores + ROMs
| Console | ID | Emulator | Model | Core Needed |
|---------|----|----------|-------|-------------|
| Game Boy | gb | RetroArch | gameboy.glb | Gambatte |
| Game Boy Color | gbc | RetroArch | gameboy.glb | Gambatte |
| Game Boy Advance | gba | RetroArch | gameboy.glb | mGBA |
| NES | nes | RetroArch | NEED | Mesen |
| SNES | snes | RetroArch | NEED | Snes9x |
| Dreamcast | dreamcast | RetroArch | dreamcast.glb | Flycast |
| 3DS | 3ds | Lime3DS (standalone) | NEED | — |
| Xbox | xbox | xemu (standalone) | NEED | — |
| Xbox 360 | xbox360 | Xenia (standalone) | NEED | — |
| Atari 2600 | atari2600 | RetroArch | NEED | Stella |

### 3D Models Needed (8)
- PS3, NES, SNES, 3DS, Xbox, Xbox 360, Atari 2600
- GB/GBC/GBA all share gameboy.glb

### Installed RetroArch Cores (`~/Library/Application Support/RetroArch/cores/`)
- `melondsds_libretro.dylib` (NDS)
- `desmume_libretro.dylib` (NDS)
- `mupen64plus_next_libretro.dylib` (N64)
- `crocods_libretro.dylib` (Amstrad — not relevant)

### Installed Standalone Emulators
- `/Applications/PCSX2.app` (PS2)
- `/Applications/Dolphin.app` (GC/Wii)
- `/Applications/Ryujinx.app` (Switch)
- `/Applications/RPCS3.app` (PS3)
- `/Applications/RetroArch.app`

### ROM Folders (`~/ROMs/`)
ps2 (25), gc (7), switch (4), wii (3), psx (1), nds (1), n64 (0), gb (0), gba (0), gbc (0), nes (0), snes (0), dreamcast (0), saturn, segacd, 3do, covers

### Key Files
- `main.js` — Electron main process, IPC game launch handler (pcsx2/ryujinx/retroarch/dolphin/rpcs3/lime3ds/xemu/xenia)
- `renderer.js` — Three.js scene, console defs, ROM scanning, carousel, cover art, hyperspeed effect (~1500 lines)
- `console-config.json` — Saved 3D positions/scales/rotations per console
- `models/` — 10 GLB files (ps2, ps1, switch, wii, dreamcast, gamecube, gameboy, nds, n64, case_dvd)
- `covers/` — 42 cover art images
- `sounds/` — whoosh, console_select, console_intro

### TODO
- [ ] Test launch for all 19 consoles
- [ ] Download missing RetroArch cores (Gambatte, mGBA, Beetle PSX, Mesen, Snes9x, Stella, Flycast)
- [ ] RetroArch may need `--libretro` flag to specify core per file type — test this
- [ ] Get 3D models for 8 missing consoles
- [ ] Wire Astrofox game catalog (35k games) into RetroFox for cover art + metadata
- [ ] Cross-platform launch commands (currently macOS only with `open -a`)
- [ ] Editor mode: position new consoles in 3D scene (press E in app)

---

## Astrofox ↔ RetroFox Integration

### Architecture
RetroFox Electron is the shell. Astrofox Next.js runs as a child process (port 3001). One window, two modes:
1. **3D Launcher** — Three.js canvas (home, browse consoles, play games)
2. **Store** — `WebContentsView` overlay loading Astrofox pages

### Integration Points
- `src/lib/retrofox.ts` — SYSTEM_SLUG_MAP, download to `~/ROMs/`, cover manifest at `~/ROMs/covers.json`
- `src/app/api/add-to-retrofox/route.ts` — Downloads game, extracts .7z, saves to ROM folder
- `src/app/api/save-cover/route.ts` — Saves cover art + updates covers.json manifest
- `src/app/api/library/route.ts` — Scans `~/ROMs/` subfolders, returns game list with cover status

### Known Gotchas (Merge Integration)
- **WebContentsView z-index**: It's a native view, not DOM — CSS z-index won't layer with HTML elements. Use bounds positioning or nav bar approach instead of floating overlays.
- **Keyboard focus**: RetroFox keydown handler (ArrowLeft/Right, Enter, Escape, E) fires even when WebContentsView has focus. Guard with `if (currentMode !== 'launcher') return;`
- **Canvas sizing**: Adding 45px nav bar breaks Three.js aspect ratio. Must subtract NAV_HEIGHT from innerHeight in camera setup + resize handler.
- **SearchBar navigation**: Uses `window.location.href` — should use `useRouter().push()` for SPA behavior in WebContentsView.
- **target="_blank" links**: Emulation page has external links that would open new Electron windows. Need `setWindowOpenHandler` to redirect to system browser.
- **Bun dependency**: Astrofox server requires `bun` in PATH. For distribution, bundle Bun or detect path.
- **Next.js startup**: Takes 3-5s. Store nav buttons disabled until server responds.
- **Port conflicts**: If 3001 is taken, server fails. Implement port fallback (3001→3010).
- **Cover manifest race**: If user switches to launcher before cover save completes, cover won't show until next refresh. Minor/acceptable.
- **nodeIntegration**: RetroFox has `nodeIntegration: true` — fine for local desktop app, but future TODO to add preload.js bridge for security.
- **Galaga localStorage**: Works fine in WebContentsView (separate storage partition).
- **ManualViewer fullscreen**: `requestFullscreen()` may fail in WebContentsView, already has `.catch(() => {})`.

### Nav Buttons (RetroFox)
Home / Get Games / My Collection / Emulators

### Console Readiness Detection
Planned: `src/lib/readiness.ts` detects per-console readiness by checking filesystem.
- Standalone emulators: check `/Applications/{Name}.app`
- RetroArch cores: check `~/Library/Application Support/RetroArch/cores/{name}_libretro.dylib`
- BIOS: check known paths per emulator
- ROMs: existing scan from library API

**Verified RetroArch core filenames (exact):**
- `melondsds_libretro.dylib` (NDS) — installed
- `desmume_libretro.dylib` (NDS alt) — installed
- `mupen64plus_next_libretro.dylib` (N64) — installed
- `gambatte_libretro.dylib` (GB/GBC) — NOT installed
- `mgba_libretro.dylib` (GBA) — NOT installed
- `mesen_libretro.dylib` (NES) — NOT installed
- `snes9x_libretro.dylib` (SNES) — NOT installed
- `stella_libretro.dylib` (Atari 2600) — NOT installed
- `flycast_libretro.dylib` (Dreamcast) — NOT installed
- `mednafen_psx_libretro.dylib` (PSX) — NOT installed

**Verified BIOS paths:**
- PCSX2: `~/Library/Application Support/PCSX2/bios/` (has SCPH-39001.bin + others)
- RetroArch system: `~/Library/Application Support/RetroArch/system/` (has NDS bios7/9, firmware.bin, BIOSGBA.ROM)
- No PSX BIOS (scph5501.bin) detected

**Installed standalone emulators:** PCSX2, Dolphin, RetroArch, RPCS3, Ryujinx
**NOT installed:** Lime3DS, xemu, Xenia (Xenia is Windows-only)

### Library Page Redesign
Two sections:
1. "Ready to Play" — consoles with emulator + ROMs (PS2, GC, Wii, Switch, NDS currently)
2. "Not Yet Set Up" — everything else, with "Set Up" buttons → `/emulation#{anchor}`
Emulation page gets `id` attributes for anchor scrolling.

### Edge Cases (Library + Readiness)
- **macOS-only detection** — `/Applications/*.app` checks. Cross-platform is future TODO.
- **GB/GBC/GBA** — Library shows 3 separate entries, 3D launcher groups as one "gameboy". Acceptable.
- **Xenia Windows-only** — Show in emulation page as "Windows only". Detection always fails on macOS.
- **Two sources of truth** — Console defs in `renderer.js` + `consoleReadiness` in `emulators.ts` must stay synced.
- **CoverEditor preserved** — Redesigned library keeps cover management modal (props: system, romFile, gameName, onSave, onSkip, onCancel).
- **"Almost ready" consoles** — Has emulator but no ROMs → still in "Not Set Up" section. `missing[]` array shows what's needed.
- **Bun path in Electron** — Must use full path `~/.bun/bin/bun`, not just `bun` (not in Electron's PATH).
- **Port already in use** — `main.js` checks if server is already running before spawning. If port taken by existing Astrofox dev server, reuses it.

### Backups
- `~/astrofox-backup-20260309/`
- `~/Projects/game-launcher-3d-backup-20260309/`
