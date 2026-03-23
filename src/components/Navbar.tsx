"use client";

import Link from "next/link";
import { useState } from "react";

const navLinks = [
  { href: "/vault", label: "Vault" },
  { href: "/library", label: "Library" },
  { href: "/emulation", label: "Emulation" },
  { href: "/manuals", label: "Manuals" },
];

export function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-50 border-b-4 border-white bg-nes-darker">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-3 no-underline">
          <i className="nes-icon star is-small" />
          <span className="text-nes-yellow text-xs sm:text-sm">
            ASTRO FOX
          </span>
        </Link>

        {/* Desktop links */}
        <div className="hidden gap-4 md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-[10px] text-nes-white no-underline transition-colors hover:text-nes-green"
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* Mobile toggle */}
        <button
          className="nes-btn is-warning px-2 py-1 text-[8px] md:hidden"
          onClick={() => setOpen(!open)}
        >
          {open ? "X" : "MENU"}
        </button>
      </div>

      {/* Mobile dropdown */}
      {open && (
        <div className="border-t-4 border-white bg-nes-darker px-4 pb-4 md:hidden">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="block py-2 text-[10px] text-nes-white no-underline hover:text-nes-green"
              onClick={() => setOpen(false)}
            >
              &gt; {link.label}
            </Link>
          ))}
        </div>
      )}
    </nav>
  );
}
