"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Maximize, Minimize } from "lucide-react";

interface ManualViewerProps {
  manualId: number;
  gameName: string;
}

export function ManualViewer({ manualId, gameName }: ManualViewerProps) {
  const [open, setOpen] = useState(false);
  const [totalPages, setTotalPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const [isDesktop, setIsDesktop] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [PageFlipModule, setPageFlipModule] = useState<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const flipbookRef = useRef<HTMLDivElement>(null);
  const pageFlipRef = useRef<any>(null);

  // Detect page count by probing
  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    async function detectPages() {
      // Binary search-ish: try pages until we get a tiny placeholder image
      let count = 0;
      for (let i = 0; i < 200; i++) {
        try {
          const res = await fetch(`/api/image?type=manual&id=${manualId}&page=${i}&dpi=50`);
          if (!res.ok) break;
          const contentLength = res.headers.get("content-length");
          // Placeholder images are tiny (~4KB), real pages are larger
          if (contentLength && parseInt(contentLength) < 5000 && i > 0) break;
          // Also check by reading a small amount
          const blob = await res.blob();
          if (blob.size < 5000 && i > 0) break;
          count = i + 1;
        } catch {
          break;
        }
      }
      if (!cancelled) setTotalPages(count);
    }

    detectPages();
    return () => { cancelled = true; };
  }, [open, manualId]);

  // Desktop check
  useEffect(() => {
    const check = () => setIsDesktop(window.innerWidth >= 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // Load PageFlip module
  useEffect(() => {
    if (!open || !isDesktop) return;
    import("page-flip").then((mod) => setPageFlipModule(() => mod.PageFlip));
  }, [open, isDesktop]);

  // Initialize flipbook when pages are known
  useEffect(() => {
    if (!PageFlipModule || !flipbookRef.current || !isDesktop || totalPages === 0) return;

    const containerWidth = containerRef.current?.clientWidth || 800;
    const containerHeight = containerRef.current?.clientHeight || 600;
    const bookWidth = Math.min(containerWidth * 0.8, 1000);
    const bookHeight = Math.min(containerHeight * 0.9, 800);

    const pageFlip = new PageFlipModule(flipbookRef.current, {
      width: bookWidth,
      height: bookHeight,
      showCover: false,
      flippingTime: 600,
      drawShadow: true,
      autoSize: false,
      maxShadowOpacity: 0.5,
      startPage: 0,
      size: "fixed",
      usePortrait: true,
      showPageCorners: true,
    });

    pageFlipRef.current = pageFlip;

    const pages = flipbookRef.current.querySelectorAll(".page");
    if (pages.length > 0) {
      pageFlip.loadFromHTML(pages);
      setIsReady(true);
    }

    pageFlip.on("flip", (e: any) => {
      setCurrentPage(e.data || 0);
    });

    return () => {
      try { pageFlip.destroy(); } catch {}
    };
  }, [PageFlipModule, isDesktop, totalPages]);

  // Mobile: just set ready when pages are known
  useEffect(() => {
    if (!isDesktop && totalPages > 0 && open) setIsReady(true);
  }, [isDesktop, totalPages, open]);

  // Fullscreen
  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);

  const nextPage = () => {
    if (isDesktop && pageFlipRef.current) {
      pageFlipRef.current.flipNext();
    } else {
      setCurrentPage((p) => Math.min(p + 1, totalPages - 1));
    }
  };

  const prevPage = () => {
    if (isDesktop && pageFlipRef.current) {
      try { pageFlipRef.current.flipPrev("bottom"); } catch {}
    } else {
      setCurrentPage((p) => Math.max(p - 1, 0));
    }
  };

  // Keyboard nav
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") nextPage();
      else if (e.key === "ArrowLeft") prevPage();
      else if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, totalPages, isDesktop]);

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="nes-btn is-warning text-[8px]">
        View Manual
      </button>
    );
  }

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-[9999] flex flex-col"
      style={{ background: "#1a1a2e" }}
    >
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 py-2 bg-[#0f0f1a]">
        <span className="text-[10px] text-nes-yellow">{gameName} — Manual</span>
        <div className="flex items-center gap-2">
          <a
            href={`/api/manual?id=${manualId}`}
            className="nes-btn is-primary text-[8px]"
          >
            <span className="flex items-center gap-1">
              <Download size={10} /> PDF
            </span>
          </a>
          {isDesktop && (
            <button onClick={toggleFullscreen} className="nes-btn text-[8px]">
              {isFullscreen ? <Minimize size={10} /> : <Maximize size={10} />}
            </button>
          )}
          <button onClick={() => setOpen(false)} className="nes-btn is-error text-[8px]">
            X
          </button>
        </div>
      </div>

      {/* Main viewer */}
      <div className="flex-1 relative flex items-center justify-center overflow-hidden">
        {!isReady && (
          <div className="text-white text-xs">
            Loading manual... {totalPages > 0 ? `(${totalPages} pages)` : ""}
          </div>
        )}

        {/* Desktop: PageFlip */}
        {isDesktop && totalPages > 0 && (
          <>
            <div
              ref={flipbookRef}
              style={{
                visibility: isReady ? "visible" : "hidden",
                userSelect: "none",
              }}
            >
              {Array.from({ length: totalPages }).map((_, i) => (
                <div key={i} className="page" data-density="soft">
                  <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "white" }}>
                    <img
                      src={`/api/image?type=manual&id=${manualId}&page=${i}`}
                      alt={`Page ${i + 1}`}
                      style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }}
                      loading={i < 4 ? "eager" : "lazy"}
                    />
                  </div>
                </div>
              ))}
            </div>

            {isReady && (
              <>
                <button
                  onClick={prevPage}
                  className="absolute left-4 top-1/2 -translate-y-1/2"
                  style={{ background: "rgba(0,0,0,0.6)", borderRadius: "50%", padding: 12, color: "white", border: "none", cursor: "pointer" }}
                >
                  <ChevronLeft size={24} />
                </button>
                <button
                  onClick={nextPage}
                  className="absolute right-4 top-1/2 -translate-y-1/2"
                  style={{ background: "rgba(0,0,0,0.6)", borderRadius: "50%", padding: 12, color: "white", border: "none", cursor: "pointer" }}
                >
                  <ChevronRight size={24} />
                </button>
              </>
            )}
          </>
        )}

        {/* Mobile: Simple swipe viewer */}
        {!isDesktop && totalPages > 0 && isReady && (
          <div className="w-full h-full flex items-center justify-center relative">
            <img
              src={`/api/image?type=manual&id=${manualId}&page=${currentPage}`}
              alt={`Page ${currentPage + 1}`}
              style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }}
            />
            <button
              onClick={prevPage}
              className="absolute left-2 top-1/2 -translate-y-1/2"
              style={{ background: "rgba(0,0,0,0.6)", borderRadius: "50%", padding: 8, color: "white", border: "none", cursor: "pointer" }}
            >
              <ChevronLeft size={20} />
            </button>
            <button
              onClick={nextPage}
              className="absolute right-2 top-1/2 -translate-y-1/2"
              style={{ background: "rgba(0,0,0,0.6)", borderRadius: "50%", padding: 8, color: "white", border: "none", cursor: "pointer" }}
            >
              <ChevronRight size={20} />
            </button>
          </div>
        )}
      </div>

      {/* Bottom bar */}
      <div className="text-center py-2 bg-[#0f0f1a]">
        <span className="text-[10px] text-gray-400">
          Page {currentPage + 1} of {totalPages}
        </span>
      </div>

      <style jsx global>{`
        .page { background-color: white !important; }
        .page img { pointer-events: none; user-drag: none; -webkit-user-drag: none; }
        .stf__block { box-shadow: 0 0 20px rgba(0,0,0,0.3); }
      `}</style>
    </div>
  );
}
