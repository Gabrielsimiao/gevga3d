import React, { useEffect, useRef } from "react";

export interface ConfettiBurst {
  id: number;
  kind: "income" | "expense" | "order" | "save";
  x?: number;
  y?: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  drag: number;
  rotation: number;
  rotationSpeed: number;
  flip: number;
  flipSpeed: number;
  shape: "bill" | "coin" | "flake" | "ribbon" | "star";
  color: string;
  accentColor: string;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
}

const INCOME_COLORS = [
  { main: "#10B981", accent: "#047857" },
  { main: "#34D399", accent: "#065F46" },
  { main: "#F59E0B", accent: "#B45309" },
  { main: "#FBBF24", accent: "#92400E" },
];

const EXPENSE_COLORS = [
  { main: "#F43F5E", accent: "#9F1239" },
  { main: "#FB7185", accent: "#881337" },
  { main: "#FB923C", accent: "#9A3412" },
  { main: "#94A3B8", accent: "#475569" },
];

const ORDER_COLORS = [
  { main: "#2563EB", accent: "#1D4ED8" },
  { main: "#10B981", accent: "#047857" },
  { main: "#F59E0B", accent: "#B45309" },
  { main: "#6366F1", accent: "#4338CA" },
  { main: "#38BDF8", accent: "#0284C7" },
];

const SAVE_COLORS = [
  { main: "#2563EB", accent: "#1D4ED8" },
  { main: "#10B981", accent: "#047857" },
  { main: "#F59E0B", accent: "#B45309" },
  { main: "#8B5CF6", accent: "#6D28D9" },
  { main: "#06B6D4", accent: "#0E7490" },
];

export function MoneyConfettiOverlay({ burst }: { burst: ConfettiBurst | null }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!burst) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const originX = burst.x ?? width / 2;
    const originY = burst.y ?? height * 0.38;
    const palette =
      burst.kind === "income"
        ? INCOME_COLORS
        : burst.kind === "expense"
          ? EXPENSE_COLORS
          : burst.kind === "save"
            ? SAVE_COLORS
            : ORDER_COLORS;

    const isCelebration = burst.kind === "order" || burst.kind === "save";
    const count = burst.kind === "order" ? 72 : burst.kind === "save" ? 54 : 56;
    const spawned: Particle[] = [];

    for (let i = 0; i < count; i++) {
      const spread = isCelebration ? Math.PI * 1.4 : Math.PI * 1.2;
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * spread;
      const speed = (isCelebration ? 5.2 : 4.5) + Math.random() * 10;
      const roll = Math.random();

      let shape: Particle["shape"];
      if (isCelebration) {
        shape = roll < 0.55 ? "ribbon" : roll < 0.8 ? "star" : "flake";
      } else {
        shape = roll < 0.44 ? "bill" : roll < 0.78 ? "coin" : "flake";
      }

      const colorPair = palette[Math.floor(Math.random() * palette.length)];
      if (!colorPair) continue;

      spawned.push({
        x: originX + (Math.random() - 0.5) * 32,
        y: originY + (Math.random() - 0.5) * 18,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (burst.kind === "expense" ? 0.8 : 2.5),
        gravity: shape === "bill" || shape === "ribbon" ? 0.15 : 0.22,
        drag: shape === "bill" || shape === "ribbon" ? 0.975 : 0.985,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.18,
        flip: Math.random() * Math.PI * 2,
        flipSpeed: 0.08 + Math.random() * 0.16,
        shape,
        color: colorPair.main,
        accentColor: colorPair.accent,
        size:
          shape === "bill"
            ? 18 + Math.random() * 8
            : shape === "ribbon"
              ? 10 + Math.random() * 6
              : shape === "coin" || shape === "star"
                ? 7 + Math.random() * 4
                : 6 + Math.random() * 4,
        alpha: 1,
        life: 0,
        maxLife: 100 + Math.floor(Math.random() * 45),
      });
    }

    particlesRef.current = [...particlesRef.current, ...spawned];

    const render = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      const nextParticles: Particle[] = [];

      for (const p of particlesRef.current) {
        p.life += 1;
        if (p.life >= p.maxLife || p.y > h + 60) continue;

        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        if (p.shape === "bill" || p.shape === "ribbon") {
          p.vx += Math.sin(p.life * 0.18 + p.flip) * 0.15;
        }
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.rotationSpeed;
        p.flip += p.flipSpeed;

        const fadeStart = p.maxLife * 0.72;
        p.alpha =
          p.life > fadeStart ? Math.max(0, 1 - (p.life - fadeStart) / (p.maxLife - fadeStart)) : 1;

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);

        if (p.shape === "bill") {
          const scaleY = 0.35 + Math.abs(Math.cos(p.flip)) * 0.65;
          ctx.scale(1, scaleY);
          const bw = p.size * 1.45;
          const bh = p.size * 0.78;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 3);
          ctx.fill();

          ctx.strokeStyle = p.accentColor;
          ctx.lineWidth = 1.2;
          ctx.strokeRect(-bw / 2 + 2.5, -bh / 2 + 2.5, bw - 5, bh - 5);

          ctx.fillStyle = "#FFFFFF";
          ctx.font = `bold ${Math.max(8, Math.round(bh * 0.58))}px monospace`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("$", 0, 0.5);
        } else if (p.shape === "coin") {
          const scaleX = 0.25 + Math.abs(Math.cos(p.flip)) * 0.75;
          ctx.scale(scaleX, 1);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = p.accentColor;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.72, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = "#FFFFFF";
          ctx.font = `bold ${Math.max(7, Math.round(p.size * 1.05))}px monospace`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("$", 0, 0.5);
        } else if (p.shape === "ribbon") {
          ctx.scale(1, Math.cos(p.flip));
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.roundRect(-p.size * 0.7, -p.size * 0.25, p.size * 1.4, p.size * 0.5, 2);
          ctx.fill();
        } else if (p.shape === "star") {
          const rOuter = p.size;
          const rInner = p.size * 0.42;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          for (let k = 0; k < 8; k++) {
            const r = k % 2 === 0 ? rOuter : rInner;
            const a = (k * Math.PI) / 4;
            if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
            else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.scale(1, Math.cos(p.flip));
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, (p.size * 2) / 3);
        }

        ctx.restore();
        nextParticles.push(p);
      }

      particlesRef.current = nextParticles;

      if (nextParticles.length > 0) {
        rafRef.current = window.requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, w, h);
        rafRef.current = null;
      }
    };

    if (rafRef.current === null) {
      rafRef.current = window.requestAnimationFrame(render);
    }
  }, [burst]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[100]"
    />
  );
}
