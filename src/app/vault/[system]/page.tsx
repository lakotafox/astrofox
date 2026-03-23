import Link from "next/link";
import { getGroupedGamesBySystem, systemNames } from "@/lib/games";
import { GameGrid } from "@/components/GameGrid";

export default async function SystemPage({
  params,
  searchParams,
}: {
  params: Promise<{ system: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { system } = await params;
  const { q } = await searchParams;
  const displayName = systemNames[system] ?? system;
  const allGroups = getGroupedGamesBySystem(system);

  const groups = q
    ? allGroups.filter((g) => g.name.toLowerCase().includes(q.toLowerCase()))
    : allGroups;

  const games = groups.map((g) => ({ id: g.primaryId, name: g.name }));

  return (
    <div className="pixel-stars min-h-screen">
      <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        {/* Back link */}
        <div className="mb-4">
          <Link href="/vault" className="nes-btn text-[8px]">
            &lt; Back to Vault
          </Link>
        </div>

        {/* Header */}
        <div className="mb-6 text-center">
          <h1 className="mb-2 text-sm text-nes-yellow sm:text-base">
            {displayName} Vault
          </h1>
          <p className="text-[10px] text-gray-400">
            {allGroups.length} game{allGroups.length !== 1 ? "s" : ""} available
          </p>
        </div>

        {/* Search */}
        <div className="nes-container is-dark mb-6">
          <form method="GET" action={`/vault/${system}`} className="flex items-center gap-2">
            <input
              type="text"
              name="q"
              defaultValue={q ?? ""}
              placeholder="Search games..."
              className="nes-input is-dark flex-1 text-[10px]"
            />
            <button type="submit" className="nes-btn is-primary text-[8px]">
              Search
            </button>
            {q && (
              <Link href={`/vault/${system}`} className="nes-btn is-error text-[8px] no-underline">
                Clear
              </Link>
            )}
          </form>
        </div>

        {/* Game list */}
        {games.length > 0 ? (
          <GameGrid games={games} system={system} />
        ) : (
          <div className="nes-container is-dark is-rounded text-center">
            <p className="text-[10px] text-gray-400">
              No games found for &quot;{q}&quot;.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
