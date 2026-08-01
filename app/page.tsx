"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Point = { x: number; y: number };

const PHI = (1 + Math.sqrt(5)) / 2;

const paths = [
  {
    name: "Золотая спираль",
    short: "Золотая",
    formula: "r = ae⁰·¹⁶θ",
    note: `φ = ${PHI.toFixed(3)}`,
    point: (p: number): Point => {
      const angle = -Math.PI * 4 + p * Math.PI * 6;
      const radius = 0.035 * Math.exp(0.16 * (angle + Math.PI * 4));
      return { x: radius * Math.cos(angle), y: radius * Math.sin(angle) };
    },
  },
  {
    name: "Роза",
    short: "Роза",
    formula: "r = cos(5θ)",
    note: "5 лепестков",
    point: (p: number): Point => {
      const angle = p * Math.PI * 2;
      const radius = 0.72 * Math.cos(5 * angle);
      return { x: radius * Math.cos(angle), y: radius * Math.sin(angle) };
    },
  },
  {
    name: "Фигура Лиссажу",
    short: "Лиссажу",
    formula: "x = sin(3t), y = sin(2t)",
    note: "3 : 2",
    point: (p: number): Point => {
      const t = p * Math.PI * 2;
      return { x: 0.7 * Math.sin(3 * t + Math.PI / 2), y: 0.58 * Math.sin(2 * t) };
    },
  },
  {
    name: "Лемниската",
    short: "∞",
    formula: "(x² + y²)² = a²(x² − y²)",
    note: "∞",
    point: (p: number): Point => {
      const t = p * Math.PI * 2;
      const d = 1 + Math.sin(t) ** 2;
      return { x: (0.76 * Math.cos(t)) / d, y: (0.76 * Math.sin(t) * Math.cos(t)) / d };
    },
  },
];

function drawScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  pathIndex: number,
  progress: number,
  trailLength: number,
) {
  const current = paths[pathIndex];
  const cx = width / 2;
  const cy = height / 2;
  const scale = Math.min(width * 0.55, height * 0.72);
  const position = (p: number) => {
    const point = current.point((p + 1) % 1);
    return { x: cx + point.x * scale, y: cy + point.y * scale };
  };

  ctx.clearRect(0, 0, width, height);

  ctx.beginPath();
  for (let i = 0; i <= 480; i++) {
    const q = i / 480;
    const pt = position(q);
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.strokeStyle = "rgba(131, 166, 151, 0.18)";
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 7]);
  ctx.stroke();
  ctx.setLineDash([]);

  const trailSteps = Math.floor(24 + trailLength * 80);
  for (let i = trailSteps; i >= 1; i--) {
    const from = position(progress - (i / trailSteps) * trailLength * 0.18);
    const to = position(progress - ((i - 1) / trailSteps) * trailLength * 0.18);
    const alpha = (1 - i / trailSteps) * 0.42;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.strokeStyle = `rgba(246, 210, 101, ${alpha})`;
    ctx.lineWidth = 0.7 + (1 - i / trailSteps) * 1.5;
    ctx.stroke();
  }

  const firefly = position(progress);
  const glow = ctx.createRadialGradient(firefly.x, firefly.y, 0, firefly.x, firefly.y, 32);
  glow.addColorStop(0, "rgba(255, 239, 151, .58)");
  glow.addColorStop(0.2, "rgba(246, 204, 91, .22)");
  glow.addColorStop(1, "rgba(246, 204, 91, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(firefly.x, firefly.y, 32, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowColor = "#ffe58a";
  ctx.shadowBlur = 12;
  ctx.fillStyle = "#fff4ad";
  ctx.beginPath();
  ctx.arc(firefly.x, firefly.y, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
}

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number | null>(null);
  const progressRef = useRef(0.06);
  const previousTimeRef = useRef<number | null>(null);
  const [pathIndex, setPathIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [trail, setTrail] = useState(0.62);

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    const rect = stage.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const displayWidth = Math.max(1, Math.floor(rect.width));
    const displayHeight = Math.max(1, Math.floor(rect.height));
    if (canvas.width !== displayWidth * dpr || canvas.height !== displayHeight * dpr) {
      canvas.width = displayWidth * dpr;
      canvas.height = displayHeight * dpr;
      canvas.style.width = `${displayWidth}px`;
      canvas.style.height = `${displayHeight}px`;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawScene(ctx, displayWidth, displayHeight, pathIndex, progressRef.current, trail);
  }, [pathIndex, trail]);

  useEffect(() => {
    const tick = (time: number) => {
      const previous = previousTimeRef.current ?? time;
      const delta = Math.min((time - previous) / 1000, 0.05);
      previousTimeRef.current = time;
      if (playing) progressRef.current = (progressRef.current + delta * 0.045 * speed) % 1;
      render();
      animationRef.current = requestAnimationFrame(tick);
    };
    animationRef.current = requestAnimationFrame(tick);
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [playing, render, speed]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.code === "Space") {
        event.preventDefault();
        setPlaying((value) => !value);
      }
      if (event.key === "ArrowRight") setPathIndex((value) => (value + 1) % paths.length);
      if (event.key === "ArrowLeft") setPathIndex((value) => (value - 1 + paths.length) % paths.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const choosePath = (index: number) => {
    setPathIndex(index);
    progressRef.current = 0.06;
  };

  return (
    <main className="experience">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Светлячок — в начало">
          <span className="brand-dot" />
          СВЕТЛЯЧОК
        </a>
        <p className="top-note">математика света</p>
        <div className="status"><span /> 8 PX · В ДВИЖЕНИИ</div>
      </header>

      <section className="hero" id="top">
        <div className="hero-copy">
          <p className="eyebrow">ЖИВАЯ ТРАЕКТОРИЯ · 01</p>
          <h1>Свет следует<br /><em>форме.</em></h1>
          <p className="intro">Один светлячок. Восемь пикселей.<br />Бесконечно разные пути.</p>
        </div>

        <div className="stage" ref={stageRef} onClick={() => setPlaying((value) => !value)}>
          <canvas ref={canvasRef} aria-label={`Анимация: ${paths[pathIndex].name}`} />
          <div className="axis axis-x" />
          <div className="axis axis-y" />
          <div className="coordinates">x 0.618<br />y 1.000</div>
          <button className="stage-toggle" onClick={(event) => { event.stopPropagation(); setPlaying((value) => !value); }} aria-label={playing ? "Поставить на паузу" : "Продолжить"}>
            {playing ? "Ⅱ" : "▶"}
          </button>
        </div>

        <aside className="formula-card" aria-live="polite">
          <span>ТЕКУЩАЯ ФОРМА</span>
          <strong>{paths[pathIndex].name}</strong>
          <code>{paths[pathIndex].formula}</code>
          <small>{paths[pathIndex].note}</small>
        </aside>
      </section>

      <section className="control-deck" aria-label="Управление полётом">
        <div className="path-picker">
          <span className="control-label">ТРАЕКТОРИЯ</span>
          <div className="path-buttons">
            {paths.map((path, index) => (
              <button key={path.name} className={index === pathIndex ? "active" : ""} onClick={() => choosePath(index)}>
                <span>0{index + 1}</span>{path.short}
              </button>
            ))}
          </div>
        </div>
        <label className="range-control">
          <span><b>СКОРОСТЬ</b><output>{speed.toFixed(1)}×</output></span>
          <input aria-label="Скорость" type="range" min="0.4" max="2.2" step="0.1" value={speed} onChange={(event) => setSpeed(Number(event.target.value))} />
        </label>
        <label className="range-control">
          <span><b>ДЛИНА СЛЕДА</b><output>{Math.round(trail * 100)}%</output></span>
          <input aria-label="Длина следа" type="range" min="0.12" max="1" step="0.01" value={trail} onChange={(event) => setTrail(Number(event.target.value))} />
        </label>
      </section>

      <footer>
        <span>SPACE — ПАУЗА</span>
        <p>Наблюдай за тем, как<br />математика становится движением.</p>
        <span>← → — ФОРМА</span>
      </footer>
    </main>
  );
}
