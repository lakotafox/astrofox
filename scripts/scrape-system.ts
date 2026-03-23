/**
 * Scrape all games for a given system (all regions)
 * Usage: bun run scripts/scrape-system.ts <System> [startLetter] [--usa-only]
 * Example: bun run scripts/scrape-system.ts PS2 A
 */

const BASE = "https://vimm.net";
const DELAY_MS = 1200;
const ALL_COUNTRY_IDS = Array.from({ length: 41 }, (_, i) => i + 1);

const SYSTEM = process.argv[2];
const START_LETTER = process.argv.find((a) => /^[A-Z]$/i.test(a) && a !== SYSTEM) || null;
const USA_ONLY = process.argv.includes("--usa-only");

if (!SYSTEM) {
  console.error("Usage: bun run scripts/scrape-system.ts <System> [startLetter] [--usa-only]");
  process.exit(1);
}

let COOKIE = "";

const SECTIONS = ["number", ...Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i))];

interface GameDetail {
  id: number;
  name: string;
  system: string;
  region: string;
  version: string;
  rating: string | null;
  media: {
    mediaId: number;
    serial: string;
    goodTitle: string;
    crc: string;
    md5: string;
    sha1: string;
    zippedSize: string;
    altZippedSize: string;
    altZipped2Size: string;
  }[];
  formats: { value: string; label: string; description: string }[];
  screenshotUrl: string;
  boxArtUrl: string;
}

async function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchPage(url: string): Promise<string> {
  const headers: Record<string, string> = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
  };
  if (COOKIE) headers["Cookie"] = COOKIE;
  const res = await fetch(url, { headers, tls: { rejectUnauthorized: false } });
  if (!res.ok) throw new Error(`${res.status} fetching ${url}`);
  return res.text();
}

async function enableAllRegions(): Promise<void> {
  const params = ALL_COUNTRY_IDS.map((id) => `countries%5B%5D=${id}`).join("&");
  const url = `${BASE}/vault/?action=filters&${params}&translated=1&prototype=1&demo=1&unlicensed=1&bonus=1`;
  const res = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
    },
    redirect: "manual",
    tls: { rejectUnauthorized: false },
  });
  const setCookie = res.headers.getSetCookie?.() ?? [];
  const cookies = setCookie.map((c) => c.split(";")[0]).join("; ");
  if (cookies) {
    COOKIE = cookies;
    console.log("All-region cookie set");
  } else {
    console.log("WARNING: Could not set region cookie, will scrape default regions only");
  }
}

async function getGameIds(section: string): Promise<{ id: number; name: string }[]> {
  const url = section === "number"
    ? `${BASE}/vault/?p=list&system=${SYSTEM}&section=number`
    : `${BASE}/vault/${SYSTEM}/${section}`;
  const html = await fetchPage(url);
  const games: { id: number; name: string }[] = [];
  const seen = new Set<number>();
  // Match both entries with and without onmouseover (regional entries may differ)
  const regex = /href=\s*"\/vault\/(\d+)"[^>]*>([^<]+)<\/a>/g;
  let match;
  while ((match = regex.exec(html)) !== null) {
    const id = parseInt(match[1]);
    if (!isNaN(id) && !seen.has(id)) {
      seen.add(id);
      games.push({ id, name: match[2].trim() });
    }
  }
  return games;
}

async function scrapeGame(gameId: number, name: string): Promise<GameDetail | null> {
  const html = await fetchPage(`${BASE}/vault/${gameId}`);

  const mediaMatch = html.match(/const media=(\[[\s\S]*?\]);/);
  if (!mediaMatch) return null;
  const mediaRaw = JSON.parse(mediaMatch[1]);

  const media = mediaRaw.map((m: Record<string, unknown>) => ({
    mediaId: m.ID,
    serial: m.Serial || "",
    goodTitle: m.GoodTitle ? atob(m.GoodTitle as string) : "",
    crc: (m.GoodHash as string) || "",
    md5: (m.GoodMd5 as string) || "",
    sha1: (m.GoodSha1 as string) || "",
    zippedSize: (m.ZippedText as string) || "",
    altZippedSize: (m.AltZippedText as string) || "",
    altZipped2Size: (m.AltZipped2Text as string) || "",
  }));

  const formats: { value: string; label: string; description: string }[] = [];
  const formatRegex = /option value="(\d+)"\s+title="([^"]*)"[^>]*>([^<]+)/g;
  let fmatch;
  while ((fmatch = formatRegex.exec(html)) !== null) {
    formats.push({ value: fmatch[1], label: fmatch[3].trim(), description: fmatch[2] });
  }

  const regionMatch = html.match(/class="flag"\s+title="([^"]+)"/);
  const ratingMatch = html.match(/<td>Overall<\/td><td><\/td><td>([\d.]+)/);
  const versionMatch = html.match(/"VersionString":"([^"]+)"/);

  return {
    id: gameId,
    name,
    system: SYSTEM,
    region: regionMatch?.[1] || "USA",
    version: versionMatch?.[1] || "1.0",
    rating: ratingMatch?.[1] || null,
    media,
    formats: formats.length > 0 ? formats : [{ value: "0", label: ".7z", description: "Compressed archive" }],
    screenshotUrl: `https://dl.vimm.net/image.php?type=screen&id=${gameId}`,
    boxArtUrl: `https://dl.vimm.net/image.php?type=box&id=${gameId}`,
  };
}

async function main() {
  console.log(`=== Scraping ${SYSTEM} ${USA_ONLY ? "(USA only)" : "(all regions)"} ===\n`);

  if (!USA_ONLY) {
    await enableAllRegions();
  }

  const allGames: GameDetail[] = [];

  // Load existing progress if resuming
  const outFile = `data/${SYSTEM.toLowerCase()}.json`;
  let existing: GameDetail[] = [];
  try {
    const raw = await Bun.file(outFile).text();
    existing = JSON.parse(raw);
    console.log(`Loaded ${existing.length} existing games from ${outFile}`);
  } catch {}
  const existingIds = new Set(existing.map((g) => g.id));
  allGames.push(...existing);

  let started = !START_LETTER;
  for (const section of SECTIONS) {
    if (!started) {
      if (section === START_LETTER) started = true;
      else continue;
    }

    const label = section === "number" ? "#" : section;
    console.log(`\n--- Section ${label} ---`);

    let ids: { id: number; name: string }[];
    try {
      ids = await getGameIds(section);
    } catch (err) {
      console.log(`  ERROR fetching list: ${err}`);
      continue;
    }
    console.log(`Found ${ids.length} games`);

    for (let i = 0; i < ids.length; i++) {
      const { id, name } = ids[i];
      if (existingIds.has(id)) {
        console.log(`  [${i + 1}/${ids.length}] ${name} — SKIP (exists)`);
        continue;
      }
      try {
        const detail = await scrapeGame(id, name);
        if (detail) {
          allGames.push(detail);
          existingIds.add(id);
          console.log(`  [${i + 1}/${ids.length}] ${name} — OK`);
        } else {
          console.log(`  [${i + 1}/${ids.length}] ${name} — SKIP (no media)`);
        }
      } catch (err) {
        console.log(`  [${i + 1}/${ids.length}] ${name} — ERROR: ${err}`);
      }
      await sleep(DELAY_MS);
    }

    // Save progress after each section
    await Bun.write(outFile, JSON.stringify(allGames, null, 2));
    console.log(`  Saved progress: ${allGames.length} games`);
  }

  console.log(`\nDone! ${allGames.length} total games saved to ${outFile}`);
}

main().catch(console.error);
