"use client";

import { useState, useRef, useCallback, useEffect } from "react";

interface CoverEditorProps {
  system: string;
  romFile: string;
  gameName: string;
  onSave: () => void;
  onSkip: () => void;
  onCancel: () => void;
}

const CANVAS_W = 600;
const CANVAS_H = 400;

// UV layout ratios: 48% back | 4% spine | 48% front
const BACK_END = 0.48;
const SPINE_END = 0.52;

export function CoverEditor({
  system,
  romFile,
  gameName,
  onSave,
  onSkip,
  onCancel,
}: CoverEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [imgPos, setImgPos] = useState({ x: 0, y: 0 });
  const [imgScale, setImgScale] = useState(1);
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [saving, setSaving] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  // Draw the canvas
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Background
    ctx.fillStyle = "#1a1a2e";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Draw the dropped image
    if (image) {
      const w = image.width * imgScale;
      const h = image.height * imgScale;
      ctx.drawImage(image, imgPos.x, imgPos.y, w, h);
    }

    // UV guide lines
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 2;

    // Back | Spine boundary (48%)
    const x1 = CANVAS_W * BACK_END;
    ctx.strokeStyle = "#facc15";
    ctx.beginPath();
    ctx.moveTo(x1, 0);
    ctx.lineTo(x1, CANVAS_H);
    ctx.stroke();

    // Spine | Front boundary (52%)
    const x2 = CANVAS_W * SPINE_END;
    ctx.strokeStyle = "#facc15";
    ctx.beginPath();
    ctx.moveTo(x2, 0);
    ctx.lineTo(x2, CANVAS_H);
    ctx.stroke();

    ctx.setLineDash([]);

    // Labels
    ctx.fillStyle = "rgba(250, 204, 21, 0.6)";
    ctx.font = "11px 'Press Start 2P', monospace";
    ctx.textAlign = "center";
    ctx.fillText("BACK", x1 / 2, 20);
    ctx.fillText("SPINE", (x1 + x2) / 2, 20);
    ctx.fillText("FRONT", (x2 + CANVAS_W) / 2, 20);

    // Border
    ctx.strokeStyle = "#333";
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, CANVAS_W, CANVAS_H);
  }, [image, imgPos, imgScale]);

  useEffect(() => {
    draw();
  }, [draw]);

  // Handle file drop
  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (!file || !file.type.startsWith("image/")) return;
    loadImageFile(file);
  }

  function loadImageFile(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        // Fit image to canvas initially
        const scaleX = CANVAS_W / img.width;
        const scaleY = CANVAS_H / img.height;
        const scale = Math.max(scaleX, scaleY);
        setImgScale(scale);
        setImgPos({
          x: (CANVAS_W - img.width * scale) / 2,
          y: (CANVAS_H - img.height * scale) / 2,
        });
        setImage(img);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  }

  // Mouse drag to reposition
  function handleMouseDown(e: React.MouseEvent) {
    if (!image) return;
    setDragging(true);
    setDragStart({ x: e.clientX - imgPos.x, y: e.clientY - imgPos.y });
  }

  function handleMouseMove(e: React.MouseEvent) {
    if (!dragging) return;
    setImgPos({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  }

  function handleMouseUp() {
    setDragging(false);
  }

  // Scroll wheel to resize
  function handleWheel(e: React.WheelEvent) {
    if (!image) return;
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.05 : 0.05;
    setImgScale((prev) => Math.max(0.1, prev + delta));
  }

  // Save: composite canvas to image and POST
  async function handleSave() {
    const canvas = canvasRef.current;
    if (!canvas || !image) return;
    setSaving(true);

    // Draw a clean version without guide lines for the final output
    const exportCanvas = document.createElement("canvas");
    exportCanvas.width = CANVAS_W;
    exportCanvas.height = CANVAS_H;
    const ctx = exportCanvas.getContext("2d")!;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    const w = image.width * imgScale;
    const h = image.height * imgScale;
    ctx.drawImage(image, imgPos.x, imgPos.y, w, h);

    exportCanvas.toBlob(async (blob) => {
      if (!blob) {
        setSaving(false);
        return;
      }

      const formData = new FormData();
      formData.append("image", blob, "cover.png");
      formData.append("system", system);
      formData.append("romFile", romFile);
      formData.append("gameName", gameName);
      formData.append("coverType", "wrap");

      try {
        const res = await fetch("/api/save-cover", {
          method: "POST",
          body: formData,
        });
        if (res.ok) {
          onSave();
        } else {
          alert("Failed to save cover");
        }
      } catch {
        alert("Failed to save cover");
      }
      setSaving(false);
    }, "image/png");
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80">
      <div className="w-full max-w-[660px] p-4">
        <div className="nes-container is-dark is-rounded">
          <h3 className="mb-2 text-center text-[10px] text-nes-yellow">
            Add Cover Art
          </h3>
          <p className="mb-4 text-center text-[8px] text-gray-400">
            Drag an image onto the canvas. Scroll to resize, drag to position.
          </p>

          {/* Canvas */}
          <div
            className={`mx-auto mb-4 border-2 ${
              dragOver ? "border-nes-green" : "border-gray-700"
            }`}
            style={{ width: CANVAS_W, maxWidth: "100%" }}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
          >
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              style={{ width: "100%", height: "auto", cursor: image ? "grab" : "default" }}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              onWheel={handleWheel}
            />
          </div>

          {!image && (
            <div className="mb-4 text-center">
              <p className="mb-2 text-[9px] text-gray-500">
                Drop an image here from your browser or Finder
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) loadImageFile(file);
                }}
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="nes-btn is-primary"
                style={{ fontSize: "9px", padding: "6px 16px" }}
              >
                Choose File
              </button>
            </div>
          )}

          {/* Buttons */}
          <div className="flex justify-center gap-3">
            <button
              onClick={handleSave}
              disabled={!image || saving}
              className={`nes-btn ${image ? "is-success" : "is-disabled"}`}
              style={{ fontSize: "9px", padding: "6px 16px" }}
            >
              {saving ? "Saving..." : "Save Cover"}
            </button>
            <button
              onClick={onSkip}
              className="nes-btn is-warning"
              style={{ fontSize: "9px", padding: "6px 16px" }}
            >
              Skip
            </button>
            <button
              onClick={onCancel}
              className="nes-btn"
              style={{ fontSize: "9px", padding: "6px 16px" }}
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
