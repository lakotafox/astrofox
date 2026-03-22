import Link from "next/link";
import { getGameWithVariants, systemNames } from "@/lib/games";
import { loadManuals } from "@/lib/manuals";
import { notFound } from "next/navigation";
import { GameInfoPanel } from "@/components/GameInfoPanel";
import { AddToLibrary } from "@/components/AddToLibrary";

export default async function GamePage({
  params,
}: {
  params: Promise<{ system: string; id: string }>;
}) {
  const { system, id } = await params;
  const result = getGameWithVariants(Number(id));

  if (!result) {
    notFound();
  }

  const { game, variants } = result;

  const displayName = systemNames[system] ?? system;
  const media = game.media[0];

  // Find matching manual
  const manuals = loadManuals();
  const manual = manuals.find(
    (m) => m.name.toLowerCase() === game.name.toLowerCase() && m.system.toLowerCase() === game.system.toLowerCase()
  );

  // Build star rating (out of 10, display as 5 stars)
  const ratingNum = parseFloat(game.rating);
  const starCount = Math.round(ratingNum);

  return (
    <div className="pixel-stars min-h-screen">
      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        {/* Back link */}
        <div className="mb-6">
          <Link href={`/vault/${system}`} className="nes-btn text-[8px]">
            &lt; Back to {displayName}
          </Link>
        </div>

        {/* Game title */}
        <div className="mb-8 text-center">
          <h1 className="mb-2 text-xs text-nes-yellow sm:text-sm">
            {game.name}
          </h1>
          <span className="nes-badge">
            <span className="is-primary">{displayName}</span>
          </span>
        </div>

        {/* Images */}
        <div className="mb-8 grid gap-6 md:grid-cols-2">
          <div className="nes-container is-dark with-title">
            <p className="title">Box Art</p>
            <div className="flex justify-center">
              <img
                src={`/api/image?type=box&id=${game.id}`}
                alt={`${game.name} box art`}
                className="max-h-80 w-auto"
                style={{ imageRendering: "auto" }}
              />
            </div>
          </div>

          <div className="nes-container is-dark with-title">
            <p className="title">Screenshot</p>
            <div className="flex justify-center">
              <img
                src={`/api/image?type=screen&id=${game.id}`}
                alt={`${game.name} screenshot`}
                className="max-h-80 w-auto"
                style={{ imageRendering: "auto" }}
              />
            </div>
          </div>
        </div>

        {/* Rating */}
        <div className="nes-container is-dark is-rounded mb-8 text-center">
          <p className="mb-2 text-[10px] text-gray-400">Player Rating</p>
          <div className="mb-2 flex items-center justify-center gap-1">
            {Array.from({ length: 10 }).map((_, i) => (
              <i
                key={i}
                className={`nes-icon is-small ${
                  i < starCount ? "star" : "star is-transparent"
                }`}
              />
            ))}
          </div>
          <p className="text-[12px] text-nes-yellow">{game.rating} / 10</p>
        </div>

        {/* Region Picker */}
        {variants.length > 1 && (
          <div className="nes-container is-dark is-rounded mb-8 text-center">
            <p className="mb-2 text-[8px] text-gray-500">Available Regions</p>
            <div className="flex flex-wrap justify-center gap-2">
              {variants.map((v) => (
                <Link
                  key={v.id}
                  href={`/vault/${system}/${v.id}`}
                  className={`nes-btn text-[8px] no-underline ${
                    v.id === game.id ? "is-primary" : ""
                  }`}
                >
                  {v.region} {v.version !== "1.0" ? `(${v.version})` : ""}
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Add to Library — primary action */}
        {media && (
          <AddToLibrary
            mediaId={media.mediaId}
            system={game.system}
            gameName={game.name}
            formats={game.formats}
          />
        )}

        {/* Game Info (raw download link hidden inside "more info") */}
        <GameInfoPanel
          system={game.system}
          region={game.region}
          size={media?.zippedSize ?? "N/A"}
          version={game.version}
          serial={media?.serial}
          crc={media?.crc}
          md5={media?.md5}
          sha1={media?.sha1}
          manualId={manual?.manualId}
          gameName={game.name}
          mediaId={media?.mediaId}
        />
      </section>
    </div>
  );
}
