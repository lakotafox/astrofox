"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";

interface GameGridProps {
  games: { id: number; name: string }[];
  system: string;
}

const LETTERS = ["#", ...Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i))];

function getLetterKey(name: string): string {
  const first = name.trim().charAt(0).toUpperCase();
  if (first >= "A" && first <= "Z") return first;
  return "#";
}

export function GameGrid({ games, system }: GameGridProps) {
  const [scale, setScale] = useState(1.7);
  const [currentLetter, setCurrentLetter] = useState("");
  const [scrubberOpen, setScrubberOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const min = 0.6;
  const max = 4;
  const step = 0.2;

  // Group games by letter
  const grouped = useMemo(() => {
    const map = new Map<string, { id: number; name: string }[]>();
    for (const game of games) {
      const letter = getLetterKey(game.name);
      if (!map.has(letter)) map.set(letter, []);
      map.get(letter)!.push(game);
    }
    return map;
  }, [games]);

  // Which letters actually have games
  const activeLetters = useMemo(() => LETTERS.filter((l) => grouped.has(l)), [grouped]);

  // Track current letter on scroll
  useEffect(() => {
    if (activeLetters.length === 0) return;
    setCurrentLetter(activeLetters[0]);

    function onScroll() {
      let found = activeLetters[0];
      for (const letter of activeLetters) {
        const el = document.getElementById(`letter-${letter}`);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 120) found = letter;
        }
      }
      setCurrentLetter(found);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [activeLetters]);

  // Keyboard zoom
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "=" || e.key === "+") {
        e.preventDefault();
        setScale((v) => Math.min(+(v + step).toFixed(1), max));
      } else if (e.key === "-" || e.key === "_") {
        e.preventDefault();
        setScale((v) => Math.max(+(v - step).toFixed(1), min));
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  // Close scrubber when clicking outside
  useEffect(() => {
    if (!scrubberOpen) return;
    function handleClick(e: MouseEvent) {
      const scrubber = document.getElementById("letter-scrubber");
      if (scrubber && !scrubber.contains(e.target as Node)) {
        setScrubberOpen(false);
      }
    }
    window.addEventListener("click", handleClick);
    return () => window.removeEventListener("click", handleClick);
  }, [scrubberOpen]);

  function jumpToLetter(letter: string) {
    const el = document.getElementById(`letter-${letter}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      setScrubberOpen(false);
    }
  }

  const imgH = Math.round(64 * scale);
  const imgW = Math.round(48 * scale);
  const fontSize = Math.round(10 * scale);
  const pad = Math.round(12 * scale);
  const gap = Math.round(12 * scale);

  return (
    <div className="relative" ref={containerRef}>
      {/* Letter scrubber - right side */}
      {activeLetters.length > 1 && (
        <div
          id="letter-scrubber"
          style={{
            position: "fixed",
            right: 16,
            top: "50%",
            transform: "translateY(-50%)",
            zIndex: 9999,
          }}
        >
          {!scrubberOpen ? (
            /* Collapsed: show current letter + A-Z label */
            <button
              onClick={(e) => { e.stopPropagation(); setScrubberOpen(true); }}
              style={{
                background: "rgba(33, 37, 41, 0.95)",
                border: "4px solid #fff",
                borderRadius: 6,
                padding: "14px 12px",
                cursor: "pointer",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 6,
              }}
            >
              <span style={{ color: "#92cc41", fontSize: 24, fontFamily: "monospace", fontWeight: "bold" }}>
                {currentLetter}
              </span>
              <span style={{ color: "#888", fontSize: 11, fontFamily: "monospace", writingMode: "vertical-lr" }}>
                A-Z
              </span>
            </button>
          ) : (
            /* Expanded: show all letters */
            <div
              style={{
                background: "rgba(33, 37, 41, 0.95)",
                border: "4px solid #fff",
                borderRadius: 6,
                padding: "8px 4px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                maxHeight: "85vh",
                overflowY: "auto",
              }}
            >
              {LETTERS.map((letter) => {
                const hasGames = grouped.has(letter);
                const isCurrent = letter === currentLetter;
                return (
                  <button
                    key={letter}
                    onClick={() => hasGames && jumpToLetter(letter)}
                    disabled={!hasGames}
                    style={{
                      background: isCurrent ? "#92cc41" : "transparent",
                      border: "none",
                      color: isCurrent ? "#212529" : hasGames ? "#fff" : "#444",
                      fontSize: 16,
                      fontFamily: "monospace",
                      fontWeight: isCurrent ? "bold" : "normal",
                      padding: "5px 14px",
                      cursor: hasGames ? "pointer" : "default",
                      borderRadius: 3,
                      width: "100%",
                      textAlign: "center",
                    }}
                  >
                    {letter}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Game list grouped by letter */}
      {activeLetters.map((letter) => (
        <div key={letter} id={`letter-${letter}`} style={{ scrollMarginTop: 100 }}>
          {/* Letter header */}
          <div
            style={{
              position: "sticky",
              top: 60,
              zIndex: 10,
              background: "rgba(18, 18, 30, 0.9)",
              backdropFilter: "blur(4px)",
              padding: "6px 0",
              marginBottom: gap,
              marginTop: letter === activeLetters[0] ? 0 : gap * 2,
              borderBottom: "2px solid #333",
            }}
          >
            <span style={{ color: "#f7d51d", fontSize: 14, fontFamily: "monospace", fontWeight: "bold" }}>
              {letter}
            </span>
            <span style={{ color: "#666", fontSize: 9, fontFamily: "monospace", marginLeft: 8 }}>
              {grouped.get(letter)!.length} game{grouped.get(letter)!.length !== 1 ? "s" : ""}
            </span>
          </div>

          {/* Games in this letter */}
          <div className="flex flex-wrap" style={{ gap }}>
            {grouped.get(letter)!.map((game) => (
              <Link
                key={game.id}
                href={`/vault/${system}/${game.id}`}
                className="nes-container is-dark is-rounded no-underline transition-all duration-200 hover:border-[#92cc41] hover:scale-105 group block"
                style={{
                  padding: pad,
                  flex: scale >= 1.2 ? "1 1 100%" : "1 1 calc(50% - " + gap + "px)",
                  minWidth: 0,
                }}
              >
                <div className="flex items-center" style={{ gap: Math.round(12 * scale) }}>
                  <img
                    src={`/api/image?type=box&id=${game.id}`}
                    alt=""
                    className="object-cover flex-shrink-0"
                    style={{
                      height: imgH,
                      width: imgW,
                      imageRendering: "auto",
                      transition: "all 0.2s",
                    }}
                  />
                  <p
                    className="min-w-0 flex-1 text-white group-hover:text-[#92cc41]"
                    style={{ fontSize, transition: "all 0.2s" }}
                  >
                    {game.name}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
