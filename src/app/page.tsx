"use client";

import { useState } from "react";
import { AtomicLogo } from "@/components/AtomicLogo";
import { SectionCard } from "@/components/SectionCard";
import { ConsoleGrid } from "@/components/ConsoleGrid";
import { SearchBar } from "@/components/SearchBar";
import { GalagaGame } from "@/components/GalagaGame";

export default function Home() {
  const [galagaActive, setGalagaActive] = useState(false);

  return (
    <div className="pixel-stars min-h-screen">
      <div
        style={{
          opacity: galagaActive ? 0 : 1,
          transition: "opacity 2s ease-out",
          pointerEvents: galagaActive ? "none" : "auto",
        }}
      >
      {/* Hero */}
      <section className="px-4 pb-8 pt-10 sm:px-6">
        <div className="mx-auto max-w-3xl text-center">
          <AtomicLogo />
        </div>
      </section>

      {/* Search */}
      <section className="mx-auto max-w-3xl px-4 pb-8 sm:px-6">
        <SearchBar />
      </section>

      {/* Sections */}
      <section className="mx-auto max-w-5xl px-4 pb-10 sm:px-6">
        <div className="mb-6 text-center">
          <span className="section-title text-nes-green">
            &lt; Station Directory &gt;
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <SectionCard
            href="/emulation"
            icon="coin"
            title="Emulation Lair"
            description="The newest and greatest console emulators for every classic system."
          />
          <SectionCard
            href="/vault"
            icon="trophy"
            title="The Vault"
            description="Every game for 33 classic consoles and handhelds."
          />
          <SectionCard
            href="/manuals"
            icon="star"
            title="Manual Project"
            description="Thousands of full-color scanned manuals. Add your own!"
          />
        </div>
      </section>

      {/* Console Browser */}
      <section className="mx-auto max-w-5xl px-4 pb-10 sm:px-6">
        <div className="mb-6 text-center">
          <span className="section-title text-nes-green">
            &lt; Browse the Vault &gt;
          </span>
        </div>
        <ConsoleGrid />
      </section>

      {/* Rocket — launches Galaga */}
        <section className="flex justify-center py-8">
          <button
            onClick={() => setGalagaActive(true)}
            className="group transition-transform hover:scale-110"
            aria-label="Launch Galaga"
          >
            <img
              src="/rocket.png"
              alt=""
              className="w-16 opacity-50 transition-opacity group-hover:opacity-100"
              style={{ imageRendering: "pixelated" }}
            />
          </button>
        </section>

      {/* Footer */}
      <footer className="border-t-4 border-white px-4 py-6">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-4 text-center sm:flex-row sm:justify-between sm:text-left">
          <div>
            <span className="text-[10px] text-nes-yellow">
              ASTRO FOX ARCHIVE
            </span>
            <p className="mt-1 text-[8px] text-gray-500">
              Games, emulators, BIOS — one single launcher.
            </p>
          </div>
          <div className="flex gap-4 text-[8px]">
            <a href="/vault" className="text-gray-500 hover:text-nes-green">
              Vault
            </a>
            <a href="/emulation" className="text-gray-500 hover:text-nes-green">
              Emulation
            </a>
          </div>
        </div>
      </footer>
      </div>

      {/* Galaga overlay */}
      {galagaActive && (
        <GalagaGame onExit={() => setGalagaActive(false)} />
      )}
    </div>
  );
}
