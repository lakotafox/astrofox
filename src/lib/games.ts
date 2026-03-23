import path from "path";
import fs from "fs";

export interface GameMedia {
  mediaId: number;
  serial: string;
  goodTitle: string;
  crc: string;
  md5: string;
  sha1: string;
  zippedSize: string;
  altZippedSize: string;
  altZipped2Size: string;
}

export interface GameFormat {
  value: string;
  label: string;
  description: string;
}

export interface Game {
  id: number;
  name: string;
  system: string;
  region: string;
  version: string;
  rating: string;
  media: GameMedia[];
  formats: GameFormat[];
  screenshotUrl: string;
  boxArtUrl: string;
}

let cachedGames: Game[] | null = null;
let cacheTime = 0;
const CACHE_TTL = 30_000; // 30s cache in dev, long enough to avoid re-parsing per request

function loadGames(): Game[] {
  const now = Date.now();
  if (cachedGames && now - cacheTime < CACHE_TTL) return cachedGames;

  const dataDir = path.join(process.cwd(), "data");
  const files = fs.readdirSync(dataDir).filter((f) => f.endsWith(".json") && !f.startsWith("manuals-"));
  const all: Game[] = [];
  for (const file of files) {
    const raw = fs.readFileSync(path.join(dataDir, file), "utf-8");
    const games = JSON.parse(raw) as Game[];
    all.push(...games);
  }
  const seen = new Set<number>();
  cachedGames = all.filter((g) => {
    if (seen.has(g.id)) return false;
    seen.add(g.id);
    return true;
  });
  cacheTime = now;
  return cachedGames;
}

/** Map of system slug -> display name */
export const systemNames: Record<string, string> = {
  Atari2600: "Atari 2600",
  Atari5200: "Atari 5200",
  NES: "Nintendo",
  SMS: "Master System",
  Atari7800: "Atari 7800",
  TG16: "TurboGrafx-16",
  Genesis: "Genesis",
  TGCD: "TurboGrafx-CD",
  SNES: "Super Nintendo",
  CDi: "CD-i",
  SegaCD: "Sega CD",
  Jaguar: "Jaguar",
  "32X": "Sega 32X",
  Saturn: "Saturn",
  PS1: "PlayStation",
  JaguarCD: "Jaguar CD",
  N64: "Nintendo 64",
  Dreamcast: "Dreamcast",
  PS2: "PlayStation 2",
  GameCube: "GameCube",
  Xbox: "Xbox",
  Xbox360: "Xbox 360",
  PS3: "PlayStation 3",
  Wii: "Wii",
  WiiWare: "WiiWare",
  GB: "Game Boy",
  Lynx: "Lynx",
  GG: "Game Gear",
  VB: "Virtual Boy",
  GBC: "Game Boy Color",
  GBA: "Game Boy Advance",
  DS: "Nintendo DS",
  PSP: "PS Portable",
  "3DS": "Nintendo 3DS",
};

export function getGamesBySystem(system: string): Game[] {
  const games = loadGames();
  return games.filter(
    (g) =>
      g.system.toLowerCase().replace(/\s+/g, "") ===
      system.toLowerCase().replace(/\s+/g, "")
  );
}

export function getGameById(id: number): Game | undefined {
  const games = loadGames();
  return games.find((g) => g.id === id);
}

export function getAllGames(): Game[] {
  return loadGames();
}

export interface GroupedGame {
  name: string;
  system: string;
  primaryId: number;
  variants: Game[];
}

export function getGroupedGamesBySystem(system: string): GroupedGame[] {
  const games = getGamesBySystem(system);
  const groups = new Map<string, Game[]>();

  for (const game of games) {
    const key = game.name.toLowerCase();
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(game);
  }

  return Array.from(groups.values())
    .filter((variants) => variants.length > 0)
    .map((variants) => {
      variants.sort((a, b) => {
        if (a.region === "USA") return -1;
        if (b.region === "USA") return 1;
        return a.region.localeCompare(b.region);
      });
      const primary = variants[0];
      return {
        name: primary.name,
        system: primary.system,
        primaryId: primary.id,
        variants,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function getGameWithVariants(id: number): { game: Game; variants: Game[] } | undefined {
  const game = getGameById(id);
  if (!game) return undefined;
  const allForSystem = getGamesBySystem(game.system);
  const variants = allForSystem
    .filter((g) => g.name.toLowerCase() === game.name.toLowerCase())
    .sort((a, b) => {
      if (a.region === "USA") return -1;
      if (b.region === "USA") return 1;
      return a.region.localeCompare(b.region);
    });
  return { game, variants };
}
