import Link from "next/link";

interface SectionCardProps {
  href: string;
  title: string;
  description: string;
  icon: "star" | "trophy" | "heart" | "like" | "coin";
}

export function SectionCard({ href, title, description, icon }: SectionCardProps) {
  return (
    <Link href={href} className="block no-underline">
      <div className="nes-container is-dark is-rounded h-full transition-transform hover:translate-y-[-2px]">
        <div className="mb-2 flex items-center gap-2">
          <i className={`nes-icon ${icon} is-small`} />
          <span className="text-xs text-nes-yellow">{title}</span>
        </div>
        <p className="text-[10px] leading-relaxed text-gray-400">
          {description}
        </p>
      </div>
    </Link>
  );
}
