import Link from "next/link";
import { getManualSystems } from "@/lib/manuals";
import { systemNames } from "@/lib/games";

export default function ManualsPage() {
  const systems = getManualSystems();
  const totalManuals = systems.reduce((sum, s) => sum + s.count, 0);

  return (
    <div className="pixel-stars min-h-screen">
      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="mb-8 text-center">
          <h1 className="mb-2 text-sm text-nes-yellow sm:text-base">
            Game Manuals
          </h1>
          <p className="text-[10px] text-gray-400">
            {totalManuals} manuals available — view on Vimm&apos;s Lair
          </p>
        </div>

        {systems.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {systems.map((s) => (
              <Link
                key={s.system}
                href={`/manuals/${s.system}`}
                className="nes-container is-dark is-rounded no-underline transition-all duration-200 hover:border-[#92cc41] hover:scale-105 group block"
              >
                <div className="text-center">
                  <p className="text-xs text-white group-hover:text-[#92cc41] sm:text-sm">
                    {systemNames[s.system] ?? s.system}
                  </p>
                  <p className="mt-2 text-[8px] text-gray-400">
                    {s.count} manual{s.count !== 1 ? "s" : ""}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="nes-container is-dark is-rounded text-center">
            <p className="text-[10px] text-gray-400">
              No manuals available yet. Check back soon!
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
