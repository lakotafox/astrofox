interface EmulatorCardProps {
  name: string;
  consoles: string[];
  links: {
    macOS: string;
    windows: string;
    linux: string;
  };
  setupNotes: string;
  biosRequired: boolean;
  icon: "star" | "trophy" | "heart" | "like" | "coin";
}

export function EmulatorCard({
  name,
  consoles,
  links,
  setupNotes,
  biosRequired,
  icon,
}: EmulatorCardProps) {
  return (
    <div className="nes-container is-dark is-rounded transition-transform hover:translate-y-[-2px]">
      <div className="mb-3 flex items-center gap-2">
        <i className={`nes-icon ${icon} is-small`} />
        <span className="text-xs text-nes-yellow">{name}</span>
      </div>

      <div className="mb-3 flex flex-wrap gap-1">
        {consoles.map((c) => (
          <span
            key={c}
            className="inline-block rounded bg-nes-dark px-2 py-1 text-[8px] text-nes-blue"
          >
            {c}
          </span>
        ))}
      </div>

      <p className="mb-4 text-[10px] leading-relaxed text-gray-400">
        {setupNotes}
      </p>

      {biosRequired && (
        <div className="mb-3 flex items-center gap-1">
          <span className="text-[8px] text-nes-red">BIOS REQUIRED</span>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <a
          href={links.macOS}
          target="_blank"
          rel="noopener noreferrer"
          className="nes-btn is-primary"
          style={{ fontSize: "8px", padding: "4px 8px" }}
        >
          macOS
        </a>
        <a
          href={links.windows}
          target="_blank"
          rel="noopener noreferrer"
          className="nes-btn is-warning"
          style={{ fontSize: "8px", padding: "4px 8px" }}
        >
          Windows
        </a>
        <a
          href={links.linux}
          target="_blank"
          rel="noopener noreferrer"
          className="nes-btn"
          style={{ fontSize: "8px", padding: "4px 8px" }}
        >
          Linux
        </a>
      </div>
    </div>
  );
}
