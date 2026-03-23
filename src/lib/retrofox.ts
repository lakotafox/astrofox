import path from "path";
import fs from "fs";
import os from "os";

/** Map Astrofox system slugs to RetroFox ROM folder names */
export const SYSTEM_SLUG_MAP: Record<string, string> = {
  PS2: "ps2",
  GameCube: "gc",
  N64: "n64",
  SNES: "snes",
  PS1: "psx",
  Dreamcast: "dreamcast",
  GB: "gb",
  GBC: "gbc",
  GBA: "gba",
  DS: "nds",
  Wii: "wii",
  NES: "nes",
  PS3: "ps3",
  "3DS": "3ds",
  Xbox: "xbox",
  Xbox360: "xbox360",
  Atari2600: "atari2600",
};

export const ROMS_BASE = path.join(os.homedir(), "ROMs");
export const COVERS_DIR = path.join(ROMS_BASE, "covers");
export const MANIFEST_PATH = path.join(ROMS_BASE, "covers.json");

/** Legacy RetroFox covers directory (handcrafted covers) — checks both dev and install paths */
function findLegacyCoversDir(): string {
  const home = os.homedir();
  const candidates = [
    path.join(home, "RetroFox", "covers"),          // installed via bundle
    path.join(home, "Projects", "game-launcher-3d", "covers"), // macOS dev
  ];
  for (const dir of candidates) {
    try { if (fs.existsSync(dir)) return dir; } catch {}
  }
  return candidates[0]; // default to bundle path
}
export const LEGACY_COVERS_DIR = findLegacyCoversDir();

/**
 * Known overrides for games where the cover filename doesn't fuzzy-match
 * the ROM filename (abbreviations, Roman numerals, accented chars, etc.)
 * Keys are lowercase substrings to match against the ROM name.
 */
const LEGACY_OVERRIDES: [string, string][] = [
  ["ocarina of time", "zeldaoot_gc_wrap.jpg"],
  ["wind waker", "zeldawindwaker_gc_wrap.jpg"],
  ["hit & run", "simpsons_hitandrun_gc_wrap.jpg"],
  ["hit run", "simpsons_hitandrun_gc_wrap.jpg"],
  ["quad power racing", "atv2_ps2_wrap_new.webp"],
  ["san andreas", "gtasanandreas_ps2_wrap.jpg"],
  ["vice city", "gtavicecity_ps2_wrap_new.jpg"],
  ["revenge of the sith", "starwarsepisode3_ps2_wrap.jpg"],
  ["episode iii", "starwarsepisode3_ps2_wrap.jpg"],
  ["battlefront ii", "battlefront2_ps2_wrap.jpg"],
  ["pokemon legends", "pokemon_za_switch.png"],
  ["pokémon legends", "pokemon_za_switch.png"],
  ["twilight princess", "zelda_tp_wii_wrap.jpg"],
];

/**
 * Check if a game has a legacy cover in the RetroFox covers directory.
 * 1. Check explicit overrides (handles abbreviations, Roman numerals, etc.)
 * 2. Fall back to fuzzy matching: extract keyword from cover filename,
 *    check substring inclusion against cleaned game name.
 */
export function findLegacyCover(gameName: string): string | null {
  try {
    if (!fs.existsSync(LEGACY_COVERS_DIR)) return null;

    const nameLower = gameName.toLowerCase();
    const nameNorm = gameName
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

    // 1. Check overrides first
    for (const [keyword, coverFile] of LEGACY_OVERRIDES) {
      if (nameLower.includes(keyword) || nameNorm.includes(keyword)) {
        const full = path.join(LEGACY_COVERS_DIR, coverFile);
        if (fs.existsSync(full)) return coverFile;
      }
    }

    // 2. Fuzzy match: clean game name, then check against cover filenames
    const gameClean = gameName
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "") // strip accents
      .replace(/\([^)]*\)/g, "")
      .replace(/\[[^\]]*\]/g, "")
      .replace(/[^a-zA-Z0-9]/g, "")
      .toLowerCase();

    const covers = fs.readdirSync(LEGACY_COVERS_DIR);
    let bestMatch: string | null = null;
    let bestLen = 0;

    for (const file of covers) {
      // Extract keyword from cover filename (before _ps2_, _gc_, etc.)
      const m = file.match(
        /^(.+?)_(?:ps2|ps3|gc|psx|switch|wii|nds|n64|gb|gbc|gba|nes|snes|dreamcast|3ds|xbox|xbox360|atari2600)[\._]/i
      );
      if (!m) continue;
      const keyword = m[1].toLowerCase().replace(/[^a-z0-9]/g, "");
      if (keyword.length < 3) continue;

      if (gameClean.includes(keyword) || keyword.includes(gameClean)) {
        if (keyword.length > bestLen) {
          bestLen = keyword.length;
          bestMatch = file;
        }
      }
    }

    return bestMatch;
  } catch {}
  return null;
}

export interface CoverEntry {
  type: "wrap" | "front";
  file: string;
}

export interface CoverManifest {
  entries: Record<string, Record<string, CoverEntry>>;
}

export function readManifest(): CoverManifest {
  try {
    if (fs.existsSync(MANIFEST_PATH)) {
      return JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf-8"));
    }
  } catch {
    // corrupted file, start fresh
  }
  return { entries: {} };
}

export function writeManifest(manifest: CoverManifest): void {
  const tmp = MANIFEST_PATH + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(manifest, null, 2));
  fs.renameSync(tmp, MANIFEST_PATH);
}

export function ensureDirs(system: string): string {
  const slug = SYSTEM_SLUG_MAP[system] || system.toLowerCase();
  const romDir = path.join(ROMS_BASE, slug);
  fs.mkdirSync(romDir, { recursive: true });
  fs.mkdirSync(COVERS_DIR, { recursive: true });
  return romDir;
}

export function isExtractable(filename: string): boolean {
  return filename.endsWith(".7z");
}

export function sanitizeCoverFilename(gameName: string, system: string): string {
  const slug = SYSTEM_SLUG_MAP[system] || system.toLowerCase();
  const clean = gameName
    .replace(/\([^)]*\)/g, "") // remove (USA), (Europe), etc.
    .replace(/[^a-zA-Z0-9\s]/g, "")
    .trim()
    .replace(/\s+/g, "_")
    .toLowerCase();
  return `${clean}_${slug}_wrap.png`;
}

export function parseFilenameFromDisposition(header: string): string | null {
  // Match filename*=UTF-8''... or filename="..." or filename=...
  const utf8Match = header.match(/filename\*=UTF-8''([^;\s]+)/i);
  if (utf8Match) return decodeURIComponent(utf8Match[1]);

  const quotedMatch = header.match(/filename="([^"]+)"/i);
  if (quotedMatch) return quotedMatch[1];

  const plainMatch = header.match(/filename=([^;\s]+)/i);
  if (plainMatch) return plainMatch[1];

  return null;
}

function getPlatformUA(): string {
  if (process.platform === "win32") {
    return "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36";
  } else if (process.platform === "linux") {
    return "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36";
  }
  return "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36";
}

const VIMM_HEADERS = {
  Referer: "https://vimm.net/",
  "User-Agent": getPlatformUA(),
};

const DL_SERVERS = ["dl2.vimm.net", "dl3.vimm.net"];

/**
 * Download a game from Vimm, extract it, and place in ~/ROMs/{system}/.
 * Returns the extracted ROM filename.
 */
export async function downloadAndExtract(
  mediaId: number | string,
  system: string,
  alt?: string,
): Promise<string> {
  if (!SYSTEM_SLUG_MAP[system]) {
    throw new Error(`Unknown system: ${system}`);
  }

  const romDir = ensureDirs(system);

  let params = `?mediaId=${mediaId}`;
  if (alt && /^[0-2]$/.test(alt)) {
    params += `&alt=${alt}`;
  }

  // Try each download server
  let res: Response | null = null;
  for (const server of DL_SERVERS) {
    const url = `https://${server}/${params}`;
    res = await fetch(url, {
      headers: VIMM_HEADERS,
      redirect: "follow",
      signal: AbortSignal.timeout(10 * 60 * 1000),
      // @ts-expect-error -- Bun-specific TLS option
      tls: { rejectUnauthorized: false },
    });

    if (res.status === 429) {
      // Cancel existing and retry
      await Promise.allSettled(
        DL_SERVERS.map((s) =>
          fetch(`https://${s}/download/cancel.php`, {
            headers: VIMM_HEADERS,
            redirect: "follow",
            // @ts-expect-error -- Bun-specific TLS option
            tls: { rejectUnauthorized: false },
          }).catch(() => {})
        )
      );
      await new Promise((r) => setTimeout(r, 1500));
      res = await fetch(url, {
        headers: VIMM_HEADERS,
        redirect: "follow",
        signal: AbortSignal.timeout(10 * 60 * 1000),
        // @ts-expect-error -- Bun-specific TLS option
        tls: { rejectUnauthorized: false },
      });
    }

    if (res.ok) break;
  }

  if (!res || !res.ok) {
    throw new Error(`Vimm returned ${res?.status ?? "no response"}`);
  }

  const disposition = res.headers.get("content-disposition") || "";
  let filename = parseFilenameFromDisposition(disposition);
  if (!filename) {
    filename = `game_${mediaId}.7z`;
  }

  const filePath = path.join(romDir, filename);

  // Write to disk
  const arrayBuffer = await res.arrayBuffer();
  fs.writeFileSync(filePath, Buffer.from(arrayBuffer));

  // Extract if .7z
  if (isExtractable(filename)) {
    const { unpack } = await import("7zip-min");

    await new Promise<void>((resolve, reject) => {
      unpack(filePath, romDir, (err: Error | null) => {
        if (err) reject(err);
        else resolve();
      });
    });

    // Windows: antivirus/file locks may delay release — retry unlink
    for (let i = 0; i < 3; i++) {
      try { fs.unlinkSync(filePath); break; } catch {
        if (i < 2) await new Promise((r) => setTimeout(r, 500));
      }
    }

    // Find extracted file
    const files = fs.readdirSync(romDir);
    const extracted = files
      .filter((f) => !f.endsWith(".7z"))
      .map((f) => ({
        name: f,
        mtime: fs.statSync(path.join(romDir, f)).mtimeMs,
      }))
      .sort((a, b) => b.mtime - a.mtime);

    return extracted[0]?.name || filename.replace(".7z", "");
  }

  return filename;
}
