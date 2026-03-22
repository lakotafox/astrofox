/**
 * Re-scrape the 5 test games with format/alt size data
 */

const BASE = "https://vimm.net";
const DELAY_MS = 1500;

const gameIds = [7263, 7264, 7267, 7268, 7269];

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

async function scrapeGame(gameId: number): Promise<GameDetail | null> {
  console.log(`Fetching ${gameId}...`);
  const res = await fetch(`${BASE}/vault/${gameId}`, {
    headers: { "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)" },
  });
  const html = await res.text();

  // Name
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
    formats.push({
      value: fmatch[1],
      label: fmatch[3].trim(),
      description: fmatch[2],
    });
  }

  // Region
  const regionMatch = html.match(/class="flag"\s+title="([^"]+)"/);
  const region = regionMatch ? regionMatch[1] : "USA";

  // Rating — in the "Overall" row of the info table
  const ratingMatch = html.match(/<td>Overall<\/td><td><\/td><td>([\d.]+)/);
  const rating = ratingMatch ? ratingMatch[1] : null;

  // Version
  const versionMatch = html.match(/"VersionString":"([^"]+)"/);
  const version = versionMatch ? versionMatch[1] : "1.0";

  console.log(`  ✓ ${name} — ${formats.length} formats, mediaId: ${media[0]?.mediaId}`);

  return {
    id: gameId,
    name,
    system: "GameCube",
    region,
    version,
    rating,
    media,
    formats: formats.length > 0 ? formats : [
      { value: "0", label: ".7z", description: "Compressed archive" },
    ],
    screenshotUrl: `https://dl.vimm.net/image.php?type=screen&id=${gameId}`,
    boxArtUrl: `https://dl.vimm.net/image.php?type=box&id=${gameId}`,
  };
}

async function main() {
  console.log("=== Re-scraping with format data ===\n");
  const results: GameDetail[] = [];

  for (const id of gameIds) {
    const game = await scrapeGame(id);
    if (game) results.push(game);
    await sleep(DELAY_MS);
  }

  const outPath = `${import.meta.dir}/../data/test-gamecube-a.json`;
  await Bun.write(outPath, JSON.stringify(results, null, 2));
  console.log(`\nSaved ${results.length} games to ${outPath}`);
}

main().catch(console.error);
