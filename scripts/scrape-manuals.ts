/**
 * Scrape manual IDs from vimm.net for a given system
 * Usage: bun run scripts/scrape-manuals.ts GameCube
 */

const BASE = "https://vimm.net";
const DELAY_MS = 1200;

const SYSTEM = process.argv[2];
if (!SYSTEM) {
  console.error("Usage: bun run scripts/scrape-manuals.ts <System>");
  process.exit(1);
}

const SECTIONS = ["number", ...Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i))];

interface ManualEntry {
  manualId: number;
  name: string;
  system: string;
}

async function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchPage(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
    },
  });
  if (!res.ok) throw new Error(`${res.status} fetching ${url}`);
  return res.text();
}

async function main() {
  console.log(`=== Scraping manuals for ${SYSTEM} ===\n`);
  const allManuals: ManualEntry[] = [];

  for (const section of SECTIONS) {
    const label = section === "number" ? "#" : section;
    const url = section === "number"
      ? `${BASE}/manual/?p=list&system=${SYSTEM}&section=number`
      : `${BASE}/manual/${SYSTEM}/${section}`;

    console.log(`--- Section ${label} ---`);

    let html: string;
    try {
      html = await fetchPage(url);
    } catch (err) {
      console.log(`  ERROR: ${err}`);
      await sleep(DELAY_MS);
      continue;
    }

    // Match manual links: href="/manual/1234"
    const regex = /href="\/manual\/(\d+)"[^>]*>([^<]+)/g;
    let match;
    let count = 0;
    while ((match = regex.exec(html)) !== null) {
      allManuals.push({
        manualId: parseInt(match[1]),
        name: match[2].trim(),
        system: SYSTEM,
      });
      count++;
    }
    console.log(`  Found ${count} manuals`);
    await sleep(DELAY_MS);
  }

  const outFile = `data/manuals-${SYSTEM.toLowerCase()}.json`;
  await Bun.write(outFile, JSON.stringify(allManuals, null, 2));
  console.log(`\nDone! ${allManuals.length} manuals saved to ${outFile}`);
}

main().catch(console.error);
