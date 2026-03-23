import Link from "next/link";

interface ConsoleItem {
  slug: string;
  name: string;
  year: number;
}

const activeSystems = new Set(["PS1", "PS2", "PS3", "GameCube", "N64", "SNES", "NES", "Xbox", "Xbox360", "Wii", "GB", "GBC", "GBA", "DS", "3DS", "Atari2600", "Atari5200", "Atari7800", "Jaguar", "JaguarCD", "SMS", "TG16", "Genesis", "TGCD", "CDi", "SegaCD", "32X", "Saturn", "Dreamcast", "WiiWare", "Lynx", "GG", "VB", "PSP"]);

const consoles: ConsoleItem[] = [
  { slug: "Atari2600", name: "Atari 2600", year: 1977 },
  { slug: "Atari5200", name: "Atari 5200", year: 1982 },
  { slug: "NES", name: "Nintendo", year: 1983 },
  { slug: "SMS", name: "Master System", year: 1985 },
  { slug: "Atari7800", name: "Atari 7800", year: 1986 },
  { slug: "TG16", name: "TurboGrafx-16", year: 1987 },
  { slug: "Genesis", name: "Genesis", year: 1988 },
  { slug: "TGCD", name: "TurboGrafx-CD", year: 1988 },
  { slug: "SNES", name: "Super Nintendo", year: 1990 },
  { slug: "CDi", name: "CD-i", year: 1991 },
  { slug: "SegaCD", name: "Sega CD", year: 1991 },
  { slug: "Jaguar", name: "Jaguar", year: 1993 },
  { slug: "32X", name: "Sega 32X", year: 1994 },
  { slug: "Saturn", name: "Saturn", year: 1994 },
  { slug: "PS1", name: "PlayStation", year: 1994 },
  { slug: "JaguarCD", name: "Jaguar CD", year: 1995 },
  { slug: "N64", name: "Nintendo 64", year: 1996 },
  { slug: "Dreamcast", name: "Dreamcast", year: 1998 },
  { slug: "PS2", name: "PlayStation 2", year: 2000 },
  { slug: "GameCube", name: "GameCube", year: 2001 },
  { slug: "Xbox", name: "Xbox", year: 2001 },
  { slug: "Xbox360", name: "Xbox 360", year: 2005 },
  { slug: "PS3", name: "PlayStation 3", year: 2006 },
  { slug: "Wii", name: "Wii", year: 2006 },
  { slug: "WiiWare", name: "WiiWare", year: 2008 },
];

const handhelds: ConsoleItem[] = [
  { slug: "GB", name: "Game Boy", year: 1989 },
  { slug: "Lynx", name: "Lynx", year: 1989 },
  { slug: "GG", name: "Game Gear", year: 1990 },
  { slug: "VB", name: "Virtual Boy", year: 1995 },
  { slug: "GBC", name: "Game Boy Color", year: 1998 },
  { slug: "GBA", name: "Game Boy Advance", year: 2001 },
  { slug: "DS", name: "Nintendo DS", year: 2004 },
  { slug: "PSP", name: "PS Portable", year: 2004 },
  { slug: "3DS", name: "Nintendo 3DS", year: 2011 },
];

function ConsoleList({ items, title }: { items: ConsoleItem[]; title: string }) {
  return (
    <div>
      <p className="mb-3 text-xs text-nes-yellow">{title}</p>
      <div>
        {items.map((item) => {
          const hasGames = activeSystems.has(item.slug);
          if (!hasGames) {
            return (
              <div
                key={item.slug}
                className="flex items-center justify-between py-1 text-[10px] text-gray-600 cursor-not-allowed opacity-40"
              >
                <span>{item.name}</span>
                <span>{item.year}</span>
              </div>
            );
          }
          return (
            <Link
              key={item.slug}
              href={`/vault/${item.slug}`}
              className="flex items-center justify-between py-1 text-[10px] no-underline text-nes-white hover:text-nes-green"
            >
              <span>{item.name}</span>
              <span className="text-nes-yellow">{item.year}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function ConsoleGrid() {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <ConsoleList items={consoles} title="Consoles" />
      <ConsoleList items={handhelds} title="Handhelds" />
    </div>
  );
}
