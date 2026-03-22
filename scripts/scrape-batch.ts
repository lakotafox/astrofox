/**
 * Scrape GameCube games for a batch of letters
 * Usage: bun run scripts/scrape-batch.ts A,B,C,D,E
 */

const BASE = "https://vimm.net";
const SYSTEM = "GameCube";
const DELAY_MS = 1200;

const letters = (process.argv[2] || "A").split(",");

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
  const res = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
    },
  });
  if (!res.ok) throw new Error(`${res.status} fetching ${url}`);
  return res.text();
}

async function getGameIdsForLetter(letter: string): Promise<{ id: number; name: string }[]> {
  const html = await fetchPage(`${BASE}/vault/${SYSTEM}/${letter}`);
  const games: { id: number; name: string }[] = [];
  const regex = /href=\s*"\/vault\/(\d+)"\s+onmouseover[^>]*>([^<]+)/g;
  let match;
  while ((match = regex.exec(html)) !== null) {
    games.push({ id: parseInt(match[1]), name: match[2].trim() });
  }
  return games;
}

async function scrapeGame(gameId: number): Promise<GameDetail | null> {
  const html = await fetchPage(`${BASE}/vault/${gameId}`);

  // Name from canvas data-v (base64)
  const nameMatch = html.match(/<canvas id="canvas"[^>]*data-v="([^"]+)"/);
  const name = nameMatch ? atob(nameMatch[1]) : `Game ${gameId}`;

  // Media JSON
  const mediaMatch = html.match(/const media=(\[.*?\]);/);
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

  // Format options
  const formats: { value: string; label: string; description: string }[] = [];
  const formatRegex = /option value="(\d+)"\s+title="([^"]*)"[^>]*>([^<]+)/g;
  let fmatch;
  while ((fmatch = formatRegex.exec(html)) !== null) {
    formats.push({ value: fmatch[1], label: fmatch[3].trim(), description: fmatch[2] });
  }

  // Region
  const regionMatch = html.match(/class="flag"\s+title="([^"]+)"/);
  const region = regionMatch ? regionMatch[1] : "USA";

  // Rating
  const ratingMatch = html.match(/<td>Overall<\/td><td><\/td><td>([\d.]+)/);
  const rating = ratingMatch ? ratingMatch[1] : null;

  // Version
  const versionMatch = html.match(/"VersionString":"([^"]+)"/);
  const version = versionMatch ? versionMatch[1] : "1.0";

  return {
    id: gameId,
    name,
    system: SYSTEM,
    region,
    version,
    rating,
    media,
    formats: formats.length > 0 ? formats : [{ value: "0", label: ".7z", description: "Compressed archive" }],
    screenshotUrl: `https://dl.vimm.net/image.php?type=screen&id=${gameId}`,
    boxArtUrl: `https://dl.vimm.net/image.php?type=box&id=${gameId}`,
  };
}

async function main() {
  console.log(`Scraping ${SYSTEM} letters: ${letters.join(", ")}`);
  const allGames: GameDetail[] = [];
  let totalIds = 0;

  for (const letter of letters) {
    console.log(`\n--- Letter ${letter} ---`);
    const ids = await getGameIdsForLetter(letter);
    console.log(`Found ${ids.length} games`);
    totalIds += ids.length;

    for (let i = 0; i < ids.length; i++) {
      const { id, name } = ids[i];
      try {
        const detail = await scrapeGame(id);
        if (detail) {
          allGames.push(detail);
          console.log(`  [${i + 1}/${ids.length}] ${name} — OK`);
        } else {
          console.log(`  [${i + 1}/${ids.length}] ${name} — SKIP (no media)`);
        }
      } catch (err) {
        console.log(`  [${i + 1}/${ids.length}] ${name} — ERROR: ${err}`);
      }
      await sleep(DELAY_MS);
    }

    await sleep(500);
  }

  const outFile = `data/gamecube-${letters[0].toLowerCase()}-${letters[letters.length - 1].toLowerCase()}.json`;
  await Bun.write(outFile, JSON.stringify(allGames, null, 2));
  console.log(`\nDone! ${allGames.length}/${totalIds} games saved to ${outFile}`);
}

main().catch(console.error);
