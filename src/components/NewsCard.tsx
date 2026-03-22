interface NewsCardProps {
  date: string;
  children: React.ReactNode;
}

export function NewsCard({ date, children }: NewsCardProps) {
  return (
    <div className="nes-container is-dark is-rounded">
      <div className="mb-3 flex items-center gap-2">
        <span className="blink text-nes-green">&gt;</span>
        <span className="text-[10px] text-nes-yellow">{date}</span>
      </div>
      <div className="text-[10px] leading-[2] text-gray-300">{children}</div>
    </div>
  );
}
