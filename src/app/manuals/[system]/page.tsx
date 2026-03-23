import Link from "next/link";
import { getManualsBySystem } from "@/lib/manuals";
import { systemNames } from "@/lib/games";

export default async function ManualSystemPage({
  params,
  searchParams,
}: {
  params: Promise<{ system: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { system } = await params;
  const { q } = await searchParams;
  const displayName = systemNames[system] ?? system;
  const allManuals = getManualsBySystem(system);

  const manuals = q
    ? allManuals.filter((m) => m.name.toLowerCase().includes(q.toLowerCase()))
    : allManuals;

  return (
    <div className="pixel-stars min-h-screen">
      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="mb-4">
          <Link href="/manuals" className="nes-btn text-[8px]">
            &lt; Back to Manuals
          </Link>
        </div>

        <div className="mb-6 text-center">
          <h1 className="mb-2 text-sm text-nes-yellow sm:text-base">
            {displayName} Manuals
          </h1>
          <p className="text-[10px] text-gray-400">
            {allManuals.length} manual{allManuals.length !== 1 ? "s" : ""} available
          </p>
        </div>

        {/* Search */}
        <div className="nes-container is-dark mb-6">
          <form method="GET" action={`/manuals/${system}`} className="flex items-center gap-2">
            <input
              type="text"
              name="q"
              defaultValue={q ?? ""}
              placeholder="Search manuals..."
              className="nes-input is-dark flex-1 text-[10px]"
            />
            <button type="submit" className="nes-btn is-primary text-[8px]">
              Search
            </button>
            {q && (
              <Link href={`/manuals/${system}`} className="nes-btn is-error text-[8px] no-underline">
                Clear
              </Link>
            )}
          </form>
        </div>

        {/* Manual list */}
        {manuals.length > 0 ? (
          <div className="nes-container is-dark">
            <ul style={{ listStyle: "none", padding: 0, margin: 0 }} className="flex flex-col gap-2">
              {manuals.map((m) => (
                <li key={m.manualId} className="flex items-center justify-between gap-2">
                  <span className="text-[10px] text-white flex-1 min-w-0">
                    {m.name}
                  </span>
                  <a
                    href={`/api/manual?id=${m.manualId}`}
                    className="nes-btn is-primary text-[8px] whitespace-nowrap"
                  >
                    Download PDF
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="nes-container is-dark is-rounded text-center">
            <p className="text-[10px] text-gray-400">
              No manuals found{q ? ` for "${q}"` : ""}.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
