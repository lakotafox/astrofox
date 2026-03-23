import { NextRequest, NextResponse } from "next/server";
import { getGameById } from "@/lib/games";

// Map our system slugs to libretro thumbnail directory names
const LIBRETRO_SYSTEMS: Record<string, string> = {
  NES: "Nintendo - Nintendo Entertainment System",
  SNES: "Nintendo - Super Nintendo Entertainment System",
  N64: "Nintendo - Nintendo 64",
  GameCube: "Nintendo - GameCube",
  GB: "Nintendo - Game Boy",
  GBC: "Nintendo - Game Boy Color",
  GBA: "Nintendo - Game Boy Advance",
  DS: "Nintendo - Nintendo DS",
  "3DS": "Nintendo - Nintendo 3DS",
  Wii: "Nintendo - Wii",
  VB: "Nintendo - Virtual Boy",
  PS1: "Sony - PlayStation",
  PS2: "Sony - PlayStation 2",
  PS3: "Sony - PlayStation 3",
  PSP: "Sony - PlayStation Portable",
  Xbox: "Microsoft - Xbox",
  Xbox360: "Microsoft - Xbox 360",
  Genesis: "Sega - Mega Drive - Genesis",
  Saturn: "Sega - Saturn",
  Dreamcast: "Sega - Dreamcast",
  SegaCD: "Sega - Mega-CD - Sega CD",
  SMS: "Sega - Master System - Mark III",
  GG: "Sega - Game Gear",
  Atari2600: "Atari - 2600",
  Atari5200: "Atari - 5200",
  Atari7800: "Atari - 7800",
  Lynx: "Atari - Lynx",
  Jaguar: "Atari - Jaguar",
  JaguarCD: "Atari - Jaguar CD",
  CDi: "Philips - CD-i",
  TG16: "NEC - PC Engine - TurboGrafx 16",
  TGCD: "NEC - PC Engine CD - TurboGrafx-CD",
  "32X": "Sega - 32X",
};

// Convert Vimm game name to libretro thumbnail filename format
// Vimm: "007: Agent Under Fire" → libretro: "007 - Agent Under Fire"
function vimmToLibretroName(name: string): string {
  // Decode HTML entities from Vimm scraping (e.g. &#039; → ', &amp; → &)
  let converted = name
    .replace(/&#039;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(parseInt(code)));
  // Redump/No-Intro convention: colon becomes " -"
  converted = converted.replace(/:\s*/g, " - ");
  // Forbidden filesystem chars get replaced with _
  converted = converted.replace(/[&*/`<>?\\|"]/g, "_");
  return converted;
}

// Map Vimm region names to libretro region tags
const REGION_MAP: Record<string, string[]> = {
  USA: ["USA", "USA, Europe", "World"],
  Europe: ["Europe", "USA, Europe", "World"],
  Japan: ["Japan"],
  World: ["World", "USA", "USA, Europe"],
};

async function tryLibretroFallback(gameId: number, type: string): Promise<Response | null> {
  if (type !== "box" && type !== "box_large") return null;

  const game = getGameById(gameId);
  if (!game) return null;

  const libretroSystem = LIBRETRO_SYSTEMS[game.system];
  if (!libretroSystem) return null;

  const baseName = vimmToLibretroName(game.name);
  const systemPath = encodeURIComponent(libretroSystem);

  // Try multiple region variants
  const regions = REGION_MAP[game.region] || [game.region, "USA"];
  for (const region of regions) {
    const fullName = `${baseName} (${region})`;
    const url = `https://thumbnails.libretro.com/${systemPath}/Named_Boxarts/${encodeURIComponent(fullName)}.png`;

    try {
      const res = await fetch(url);
      if (res.ok) {
        const buffer = await res.arrayBuffer();
        if (buffer.byteLength > 1000) return new Response(buffer, { status: 200 });
      }
    } catch {
      // try next variant
    }
  }
  return null;
}

export async function GET(request: NextRequest) {
  const type = request.nextUrl.searchParams.get("type");
  const id = request.nextUrl.searchParams.get("id");

  if (!type || !id || !/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Missing type or invalid id" }, { status: 400 });
  }

  const allowedTypes = ["box", "box_large", "screen", "cart", "manual"];
  if (!allowedTypes.includes(type)) {
    return NextResponse.json({ error: "Invalid type" }, { status: 400 });
  }

  const page = request.nextUrl.searchParams.get("page") || "0";
  const dpi = request.nextUrl.searchParams.get("dpi") || "300";
  const url = type === "manual"
    ? `https://dl.vimm.net/image.php?type=manual&id=${id}&page=${page}&destDPI=${dpi}`
    : `https://dl.vimm.net/image.php?type=${type}&id=${id}`;

  try {
    const res = await fetch(url, {
      headers: {
        Referer: "https://vimm.net/",
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
      },
    });

    if (res.ok) {
      const contentType = res.headers.get("content-type") || "image/jpeg";
      const buffer = await res.arrayBuffer();

      // If Vimm returned a tiny placeholder (< 1000 bytes for box art), try libretro
      if ((type === "box" || type === "box_large") && buffer.byteLength < 1000) {
        const fallback = await tryLibretroFallback(parseInt(id), type);
        if (fallback) {
          const fbBuffer = await fallback.arrayBuffer();
          return new NextResponse(fbBuffer, {
            headers: {
              "Content-Type": "image/png",
              "Cache-Control": "public, max-age=86400",
              "X-Image-Source": "libretro",
            },
          });
        }
      }

      return new NextResponse(buffer, {
        headers: {
          "Content-Type": contentType,
          "Cache-Control": "public, max-age=86400",
          "X-Image-Source": "vimm",
        },
      });
    }

    // Vimm returned an error — try libretro fallback for box art
    const fallback = await tryLibretroFallback(parseInt(id), type);
    if (fallback) {
      const fbBuffer = await fallback.arrayBuffer();
      return new NextResponse(fbBuffer, {
        headers: {
          "Content-Type": "image/png",
          "Cache-Control": "public, max-age=86400",
          "X-Image-Source": "libretro",
        },
      });
    }

    return NextResponse.json(
      { error: "Failed to fetch image" },
      { status: res.status }
    );
  } catch {
    // Network error on Vimm — try libretro
    const fallback = await tryLibretroFallback(parseInt(id), type);
    if (fallback) {
      const fbBuffer = await fallback.arrayBuffer();
      return new NextResponse(fbBuffer, {
        headers: {
          "Content-Type": "image/png",
          "Cache-Control": "public, max-age=86400",
          "X-Image-Source": "libretro",
        },
      });
    }

    return NextResponse.json(
      { error: "Failed to fetch image" },
      { status: 500 }
    );
  }
}
