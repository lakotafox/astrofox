/**
 * Test scraper — grabs GameCube games starting with "A" from Vimm
 * Extracts: game ID, name, region, version, rating
 * Then fetches each game page for mediaId + metadata
 */

const BASE = "https://vimm.net";
const SYSTEM = "GameCube";
const LETTER = "A";
const DELAY_MS = 1500; // be respectful

interface GameListEntry {
  id: number;
  name: string;
  region: string;
  version: string;
  rating: string | null;
}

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
  }[];
  screenshotUrl: string;
  boxArtUrl: string;
  downloadUrl: string;
}

async function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchPage(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
    },
  });
  if (!res.ok) throw new Error(`${res.status} fetching ${url}`);
  return res.text();
}

// Step 1: Get game list from a letter page
async function scrapeGameList(): Promise<GameListEntry[]> {
  console.log(`Fetching ${SYSTEM} letter ${LETTER}...`);
  const html = await fetchPage(`${BASE}/vault/${SYSTEM}/${LETTER}`);

  const games: GameListEntry[] = [];
  // Pattern: href="/vault/NNNN" ... >GameName</a> ... flag title="Region" ... version ... rating
  const rowRegex =
    /href=\s*"\/vault\/(\d+)"[^>]*onmouseover[^>]*>([^<]+)<\/a>.*?class="flag"\s+title="([^"]*)".*?text-align:center">([^<]*)<\/td>.*?rating[^"]*id=\d+"[^>]*>([^<]*)<\/a>/g;

  let match;
  while ((match = rowRegex.exec(html)) !== null) {
    games.push({
      id: parseInt(match[1]),
      name: match[2].trim(),
      region: match[3],
      version: match[4].trim(),
      rating: match[5].trim() || null,
    });
  }

  // Simpler fallback if the complex regex misses some
  if (games.length === 0) {
    const simpleRegex =
      /href=\s*"\/vault\/(\d+)"\s+onmouseover[^>]*>([^<]+)<\/a>/g;
    while ((match = simpleRegex.exec(html)) !== null) {
      games.push({
        id: parseInt(match[1]),
        name: match[2].trim(),
        region: "",
        version: "",
        rating: null,
      });
    }
  }

  return games;
}

// Step 2: Get detailed info from individual game page
async function scrapeGameDetail(
  entry: GameListEntry
): Promise<GameDetail | null> {
  console.log(`  Fetching detail for ${entry.name} (${entry.id})...`);
  const html = await fetchPage(`${BASE}/vault/${entry.id}`);

  // Extract media JSON
  const mediaMatch = html.match(/const media=(\[.*?\]);/);
  if (!mediaMatch) {
    console.log(`    WARNING: No media data found for ${entry.name}`);
    return null;
  }

  const mediaRaw = JSON.parse(mediaMatch[1]);
  const media = mediaRaw.map((m: Record<string, unknown>) => ({
    mediaId: m.ID,
    serial: m.Serial || "",
    goodTitle: m.GoodTitle ? atob(m.GoodTitle as string) : "",
    crc: (m.GoodHash as string) || (m.Crc as string) || "",
    md5: (m.GoodMd5 as string) || (m.Md5 as string) || "",
    sha1: (m.GoodSha1 as string) || (m.Sha1 as string) || "",
    zippedSize: (m.ZippedText as string) || "",
  }));

  return {
    id: entry.id,
    name: entry.name,
    system: SYSTEM,
    region: entry.region,
    version: entry.version,
    rating: entry.rating,
    media,
    screenshotUrl: `https://dl.vimm.net/image.php?type=screen&id=${entry.id}`,
    boxArtUrl: `https://dl.vimm.net/image.php?type=box&id=${entry.id}`,
    downloadUrl: `https://dl3.vimm.net/?mediaId=${media[0]?.mediaId}`,
  };
}

// Main
async function main() {
  console.log("=== Astro Fox Archive — Test Scrape ===\n");

  // Get list
  const games = await scrapeGameList();
  console.log(`Found ${games.length} games for ${SYSTEM}/${LETTER}\n`);

  if (games.length === 0) {
    console.log("No games found. Check the regex.");
    return;
  }

  // Scrape first 5 for testing
  const testBatch = games.slice(0, 5);
  const details: GameDetail[] = [];

  for (const game of testBatch) {
    const detail = await scrapeGameDetail(game);
    if (detail) {
      details.push(detail);
      console.log(
        `    ✓ ${detail.name} — mediaId: ${detail.media[0]?.mediaId}, size: ${detail.media[0]?.zippedSize}`
      );
    }
    await sleep(DELAY_MS);
  }

  // Save results
  const outPath = `${import.meta.dir}/../data/test-${SYSTEM.toLowerCase()}-${LETTER.toLowerCase()}.json`;
  await Bun.write(outPath, JSON.stringify(details, null, 2));
  console.log(`\nSaved ${details.length} games to ${outPath}`);
}

main().catch(console.error);
