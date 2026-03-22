export function AtomicLogo() {
  return (
    <div className="mb-6 flex flex-col items-center gap-4">
      {/* Pixel fox face made with NES icons */}
      <div className="flex items-center gap-2">
        <i className="nes-icon star is-medium" />
        <i className="nes-icon trophy is-medium" />
        <i className="nes-icon star is-medium" />
      </div>

      <h1 className="text-center text-xl leading-relaxed sm:text-3xl">
        <span className="text-nes-yellow">ASTRO</span>{" "}
        <span className="text-nes-red">FOX</span>
        <br />
        <span className="text-sm text-nes-white sm:text-lg">ARCHIVE</span>
      </h1>

      <p className="text-center text-[10px] text-gray-400">
        - Preserving the Classics Since 1997 -
      </p>
    </div>
  );
}
