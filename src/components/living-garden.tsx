"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import styles from "./living-garden.module.css";
import { frameDelta, isPondPoint, randomPondPoint } from "./scene-geometry";

type RainDrop = {
  x: number;
  y: number;
  length: number;
  speed: number;
  opacity: number;
  width: number;
};

type Ripple = {
  x: number;
  y: number;
  age: number;
  duration: number;
  radius: number;
  opacity: number;
};

const runoff = [
  [13, 82, -0.2],
  [37, 124, -0.8],
  [64, 94, -2.5],
  [89, 132, -1.1],
];

function makeDrop(width: number, height: number, startAbove = false): RainDrop {
  return {
    x: Math.random() * (width + 180) - 90,
    y: startAbove ? -Math.random() * height : Math.random() * height,
    length: 10 + Math.random() * 24,
    speed: 620 + Math.random() * 650,
    opacity: 0.13 + Math.random() * 0.34,
    width: 0.45 + Math.random() * 0.7,
  };
}

export default function LivingGarden() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    let drops: RainDrop[] = [];
    let ripples: Ripple[] = [];
    let animationFrame = 0;
    let previousTime = performance.now();
    let nextSplash = 0;

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.6);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.max(90, Math.min(250, Math.round((width * height) / 7200)));
      drops = Array.from({ length: count }, () => makeDrop(width, height));
      ripples = Array.from({ length: 8 }, () => {
        const point = randomPondPoint(width, height);
        return {
          ...point,
          age: Math.random() * 1.4,
          duration: 1.5 + Math.random() * 0.9,
          radius: 10 + Math.random() * 18,
          opacity: 0.12 + Math.random() * 0.14,
        };
      });
    };

    const draw = (time: number) => {
      const delta = frameDelta(time, previousTime);
      previousTime = time;
      const rainPulse = 0.82 + Math.sin(time / 8300) * 0.1 + Math.sin(time / 21700) * 0.08;
      const wind = 0.075 + Math.sin(time / 12700) * 0.028;
      context.clearRect(0, 0, width, height);
      context.lineCap = "round";

      for (const drop of drops) {
        if (!paused && !reducedMotion) {
          drop.y += drop.speed * delta * rainPulse;
          drop.x -= drop.speed * delta * wind;
          if (drop.y - drop.length > height || drop.x < -100) {
            Object.assign(drop, makeDrop(width, height, true));
          }
        }
        const depth = Math.min(1, drop.length / 32);
        context.strokeStyle = `rgba(222, 224, 207, ${drop.opacity * rainPulse})`;
        context.lineWidth = drop.width;
        context.beginPath();
        context.moveTo(drop.x, drop.y);
        context.lineTo(drop.x - drop.length * wind, drop.y + drop.length);
        context.stroke();
        if (depth > 0.75) {
          context.strokeStyle = `rgba(244, 239, 215, ${drop.opacity * rainPulse * 0.28})`;
          context.beginPath();
          context.moveTo(drop.x + 1.5, drop.y + 2);
          context.lineTo(drop.x - drop.length * wind + 1.5, drop.y + drop.length * 0.72);
          context.stroke();
        }
      }

      if (!paused && !reducedMotion && time > nextSplash) {
        const point = randomPondPoint(width, height);
        ripples.push({
          ...point,
          age: 0,
          duration: 0.9 + Math.random() * 0.7,
          radius: 8 + Math.random() * 18,
          opacity: 0.18 + Math.random() * 0.2,
        });
        nextSplash = time + (100 + Math.random() * 190) / rainPulse;
      }

      ripples = ripples.filter((ripple) => ripple.age < ripple.duration);
      for (const ripple of ripples) {
        if (!paused && !reducedMotion) ripple.age += delta;
        const progress = Math.min(ripple.age / ripple.duration, 1);
        const opacity = Math.sin(progress * Math.PI) * ripple.opacity;
        context.strokeStyle = `rgba(223, 223, 199, ${opacity})`;
        context.lineWidth = 0.65;
        context.beginPath();
        context.ellipse(
          ripple.x,
          ripple.y,
          ripple.radius * progress,
          ripple.radius * progress * 0.27,
          0,
          0,
          Math.PI * 2,
        );
        context.stroke();
      }

      if (!paused && !reducedMotion) animationFrame = requestAnimationFrame(draw);
    };

    const disturb = (event: PointerEvent) => {
      const bounds = canvas.getBoundingClientRect();
      const x = event.clientX - bounds.left;
      const y = event.clientY - bounds.top;
      if (!isPondPoint(x, y, width, height)) return;
      ripples.push({ x, y, age: 0, duration: 1.8, radius: 48, opacity: 0.44 });
      if (paused || reducedMotion) draw(performance.now());
    };

    resize();
    window.addEventListener("resize", resize);
    canvas.addEventListener("pointerdown", disturb);
    draw(previousTime);

    return () => {
      cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("pointerdown", disturb);
    };
  }, [paused]);

  return (
    <main className={`${styles.scene} ${paused ? styles.paused : ""}`}>
      <h1 className={styles.srOnly}>Omar Alhait — a living bonsai garden</h1>
      <Image
        className={styles.painting}
        src="/images/bonsai-garden-rain.png"
        alt="A mature juniper bonsai on a moss-covered island in a rain-filled pond beside a working garden shed"
        fill
        priority
        quality={92}
        sizes="100vw"
      />
      <div className={styles.pondSheen} aria-hidden="true" />
      <div className={styles.mist} aria-hidden="true" />
      <canvas ref={canvasRef} className={styles.rainCanvas} aria-hidden="true" />
      <div className={styles.runoff} aria-hidden="true">
        {runoff.map(([x, height, delay]) => (
          <i
            key={x}
            style={
              {
                "--runoff-x": `${x}%`,
                "--runoff-height": `${height}px`,
                "--runoff-delay": `${delay}s`,
              } as CSSProperties
            }
          />
        ))}
      </div>
      <div className={styles.weatherWash} aria-hidden="true" />
      <div className={styles.vignette} aria-hidden="true" />

      <header className={styles.header}>
        <Link className={styles.home} href="/" aria-current="page">omar.fyi</Link>
        <nav aria-label="Primary navigation"><Link href="/about">About</Link></nav>
      </header>

      <div className={styles.caption}><p>A juniper, still under care.</p></div>

      <div className={styles.weather} aria-label="Scene weather">
        <span><b aria-hidden="true" /> Rain · steady</span>
        <button type="button" aria-pressed={paused} onClick={() => setPaused((current) => !current)}>
          {paused ? "Resume weather" : "Pause weather"}
        </button>
      </div>
    </main>
  );
}
