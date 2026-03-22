import { ConsoleGrid } from "@/components/ConsoleGrid";
import { SearchBar } from "@/components/SearchBar";

export default function VaultPage() {
  return (
    <div className="pixel-stars min-h-screen">
      <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="mb-2 text-sm text-nes-yellow sm:text-base">
            &lt; The Vault &gt;
          </h1>
          <p className="text-[10px] text-gray-400">
            Every game for 33 classic consoles and handhelds
          </p>
        </div>

        {/* Search */}
        <div className="mx-auto mb-10 max-w-3xl">
          <SearchBar />
        </div>

        {/* Console Grid */}
        <ConsoleGrid />
      </section>
    </div>
  );
}
