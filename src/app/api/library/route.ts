import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import {
  ROMS_BASE,
  COVERS_DIR,
  SYSTEM_SLUG_MAP,
  readManifest,
  writeManifest,
  findLegacyCover,
} from "@/lib/retrofox";
import { getConsoleStatuses, type ConsoleStatus } from "@/lib/readiness";

export interface LibraryGame {
  file: string;
  name: string;
  system: string;
  systemSlug: string;
  hasCover: boolean;
  coverSource: "manifest" | "legacy" | null;
  coverFile: string | null;
  sizeMB: number;
}

// Reverse map: folder name → display name
const SLUG_TO_DISPLAY: Record<string, string> = {};
for (const [display, slug] of Object.entries(SYSTEM_SLUG_MAP)) {
  if (!SLUG_TO_DISPLAY[slug]) SLUG_TO_DISPLAY[slug] = display;
}

// Known ROM extensions
const ROM_EXTENSIONS = new Set([
  ".iso", ".bin", ".chd", ".cue", ".ciso", ".gcz", ".rvz",
  ".nkit.iso", ".7z", ".z64", ".n64", ".v64", ".sfc", ".smc",
  ".nes", ".gb", ".gbc", ".gba", ".nds", ".dsi", ".xci", ".nsp",
  ".cdi", ".gdi", ".pbp",
]);

export async function GET() {
  const manifest = readManifest();
  const games: LibraryGame[] = [];

  if (!fs.existsSync(ROMS_BASE)) {
    return NextResponse.json({ games });
  }

  const folders = fs.readdirSync(ROMS_BASE).filter((f) => {
    const full = path.join(ROMS_BASE, f);
    return fs.statSync(full).isDirectory() && f !== "covers";
  });

  for (const folder of folders) {
    const folderPath = path.join(ROMS_BASE, folder);
    let files: string[];
    try {
      files = fs.readdirSync(folderPath);
    } catch {
      continue;
    }

    for (const file of files) {
      const ext = path.extname(file).toLowerCase();
      const isNkit = file.toLowerCase().endsWith(".nkit.iso");
      if (!isNkit && !ROM_EXTENSIONS.has(ext)) continue;

      const filePath = path.join(folderPath, file);
      let sizeMB = 0;
      try {
        sizeMB = Math.round(fs.statSync(filePath).size / (1024 * 1024));
      } catch {}

      const name = path.basename(file, isNkit ? ".nkit.iso" : ext);

      // Check covers.json manifest first
      const systemCovers = manifest.entries[folder] || {};
      const coverEntry = systemCovers[file];

      // Then check legacy RetroFox covers (fuzzy match)
      const legacyCover = !coverEntry ? findLegacyCover(name) : null;

      const hasCover = !!coverEntry || !!legacyCover;
      const coverSource = coverEntry ? "manifest" : legacyCover ? "legacy" : null;
      const coverFile = coverEntry?.file || legacyCover || null;

      games.push({
        file,
        name,
        system: SLUG_TO_DISPLAY[folder] || folder,
        systemSlug: folder,
        hasCover,
        coverSource,
        coverFile,
        sizeMB,
      });
    }
  }

  games.sort((a, b) => a.system.localeCompare(b.system) || a.name.localeCompare(b.name));

  // Group games by system slug for readiness detection
  const gamesBySlug: Record<string, LibraryGame[]> = {};
  for (const game of games) {
    if (!gamesBySlug[game.systemSlug]) gamesBySlug[game.systemSlug] = [];
    gamesBySlug[game.systemSlug].push(game);
  }

  const consoles = getConsoleStatuses(gamesBySlug);

  return NextResponse.json({ games, consoles });
}

// DELETE — remove a cover from covers.json and delete the file
export async function DELETE(req: NextRequest) {
  const { systemSlug, file } = await req.json();

  if (!systemSlug || !file) {
    return NextResponse.json({ error: "Missing systemSlug or file" }, { status: 400 });
  }

  const manifest = readManifest();
  const systemCovers = manifest.entries[systemSlug];
  if (!systemCovers || !systemCovers[file]) {
    return NextResponse.json({ error: "Cover not found in manifest" }, { status: 404 });
  }

  // Delete the cover file
  const coverFile = systemCovers[file].file;
  const coverPath = path.join(COVERS_DIR, coverFile);
  try {
    if (fs.existsSync(coverPath)) {
      fs.unlinkSync(coverPath);
    }
  } catch {}

  // Remove from manifest
  delete systemCovers[file];
  if (Object.keys(systemCovers).length === 0) {
    delete manifest.entries[systemSlug];
  }
  writeManifest(manifest);

  return NextResponse.json({ success: true });
}
