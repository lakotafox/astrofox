/**
 * Scrape GameCube games in the # section
 */
const BASE = "https://vimm.net";
const DELAY_MS = 1200;

async function fetchPage(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36" },
  });
  if (!res.ok) throw new Error(`${res.status}`);
  return res.text();
}

async function sleep(ms: number) { return new Promise((r) => setTimeout(r, ms)); }

async function main() {
  const html = await fetchPage(`${BASE}/vault/?p=list&system=GameCube&section=number`);
  const ids: { id: number; name: string }[] = [];
  const regex = /href=\s*"\/vault\/(\d+)"\s+onmouseover[^>]*>([^<]+)/g;
  let m;
  while ((m = regex.exec(html)) !== null) {
    ids.push({ id: parseInt(m[1]), name: m[2].trim() });
  }
  console.log(`Found ${ids.length} # games`);

  const games: unknown[] = [];
  for (const { id, name } of ids) {
    const gh = await fetchPage(`${BASE}/vault/${id}`);
    const mediaMatch = gh.match(/const media=(\[.*?\]);/);
    if (!mediaMatch) { console.log(`  SKIP ${name}`); continue; }
    const mediaRaw = JSON.parse(mediaMatch[1]);
    const media = mediaRaw.map((m2: Record<string, unknown>) => ({
      mediaId: m2.ID, serial: m2.Serial || "",
      goodTitle: m2.GoodTitle ? atob(m2.GoodTitle as string) : "",
      crc: (m2.GoodHash as string) || "", md5: (m2.GoodMd5 as string) || "", sha1: (m2.GoodSha1 as string) || "",
      zippedSize: (m2.ZippedText as string) || "", altZippedSize: (m2.AltZippedText as string) || "", altZipped2Size: (m2.AltZipped2Text as string) || "",
    }));
    const formats: { value: string; label: string; description: string }[] = [];
    const fr = /option value="(\d+)"\s+title="([^"]*)"[^>]*>([^<]+)/g;
    let fm;
    while ((fm = fr.exec(gh)) !== null) formats.push({ value: fm[1], label: fm[3].trim(), description: fm[2] });
    const regionMatch = gh.match(/class="flag"\s+title="([^"]+)"/);
    const ratingMatch = gh.match(/<td>Overall<\/td><td><\/td><td>([\d.]+)/);
    const versionMatch = gh.match(/"VersionString":"([^"]+)"/);
    games.push({
      id, name, system: "GameCube", region: regionMatch?.[1] || "USA", version: versionMatch?.[1] || "1.0",
      rating: ratingMatch?.[1] || null, media,
      formats: formats.length > 0 ? formats : [{ value: "0", label: ".7z", description: "Compressed archive" }],
      screenshotUrl: `https://dl.vimm.net/image.php?type=screen&id=${id}`,
      boxArtUrl: `https://dl.vimm.net/image.php?type=box&id=${id}`,
    });
    console.log(`  ${name} — OK`);
    await sleep(DELAY_MS);
  }
  await Bun.write("data/gamecube-num.json", JSON.stringify(games, null, 2));
  console.log(`Saved ${games.length} games`);
}
main().catch(console.error);
