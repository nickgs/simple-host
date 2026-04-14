"use client";

import { useEffect, useRef } from "react";

const PIXEL_SIZE = 8;
const COLORS_LIGHT = [
  [59, 130, 246],   // blue-500
  [99, 102, 241],   // indigo-500
  [139, 92, 246],   // violet-500
  [168, 85, 247],   // purple-500
  [236, 72, 153],   // pink-500
  [59, 130, 246],   // blue-500 (wrap)
];
const COLORS_DARK = [
  [96, 165, 250],   // blue-400
  [129, 140, 248],  // indigo-400
  [167, 139, 250],  // violet-400
  [192, 132, 252],  // purple-400
  [244, 114, 182],  // pink-400
  [96, 165, 250],   // blue-400 (wrap)
];

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function getColor(colors: number[][], t: number): [number, number, number] {
  const scaled = t * (colors.length - 1);
  const i = Math.floor(scaled);
  const f = scaled - i;
  const c1 = colors[Math.min(i, colors.length - 1)];
  const c2 = colors[Math.min(i + 1, colors.length - 1)];
  return [lerp(c1[0], c2[0], f), lerp(c1[1], c2[1], f), lerp(c1[2], c2[2], f)];
}

export default function PixelWave() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;

    function resize() {
      canvas!.width = canvas!.offsetWidth;
      canvas!.height = canvas!.offsetHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    function draw(time: number) {
      const w = canvas!.width;
      const h = canvas!.height;
      const cols = Math.ceil(w / PIXEL_SIZE);
      const rows = Math.ceil(h / PIXEL_SIZE);
      const isDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      const colors = isDark ? COLORS_DARK : COLORS_LIGHT;

      ctx!.clearRect(0, 0, w, h);

      const t = time * 0.001;

      for (let col = 0; col < cols; col++) {
        // Multiple sine waves for organic flow
        const x = col / cols;
        const wave1 = Math.sin(x * 4 + t * 0.8) * 0.3;
        const wave2 = Math.sin(x * 7 - t * 1.2) * 0.15;
        const wave3 = Math.sin(x * 2 + t * 0.5) * 0.2;
        const waveHeight = (wave1 + wave2 + wave3 + 0.65) * rows;

        const startRow = Math.max(0, Math.floor(rows - waveHeight));

        for (let row = startRow; row < rows; row++) {
          const depth = (row - startRow) / (rows - startRow);
          const colorT = (x + t * 0.1) % 1;
          const [r, g, b] = getColor(colors, colorT);

          // Fade in at top of wave, full at bottom
          const alpha = Math.min(1, depth * 3) * (0.4 + depth * 0.6);

          // Shimmer effect
          const shimmer = Math.sin(col * 0.5 + row * 0.3 + t * 3) * 0.15 + 0.85;

          ctx!.fillStyle = `rgba(${Math.round(r * shimmer)}, ${Math.round(g * shimmer)}, ${Math.round(b * shimmer)}, ${alpha})`;
          ctx!.fillRect(col * PIXEL_SIZE, row * PIXEL_SIZE, PIXEL_SIZE - 1, PIXEL_SIZE - 1);
        }
      }

      // Floating pixel particles
      for (let i = 0; i < 20; i++) {
        const px = ((Math.sin(t * 0.3 + i * 1.7) * 0.5 + 0.5) * w);
        const baseY = h * 0.4;
        const py = baseY + Math.sin(t * 0.5 + i * 2.3) * h * 0.15 + Math.cos(t * 0.7 + i) * h * 0.1;
        const colorT = (i / 20 + t * 0.05) % 1;
        const [r, g, b] = getColor(colors, colorT);
        const pAlpha = (Math.sin(t * 2 + i * 1.1) * 0.3 + 0.5);

        ctx!.fillStyle = `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${pAlpha})`;
        const snapX = Math.round(px / PIXEL_SIZE) * PIXEL_SIZE;
        const snapY = Math.round(py / PIXEL_SIZE) * PIXEL_SIZE;
        ctx!.fillRect(snapX, snapY, PIXEL_SIZE - 1, PIXEL_SIZE - 1);
      }

      animId = requestAnimationFrame(draw);
    }

    animId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-48 mt-auto pointer-events-none"
      aria-hidden="true"
    />
  );
}
