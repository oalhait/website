"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { BirdVisit, PERCH, sceneTransform, toScreen } from "./bird-model.mjs";
import styles from "./living-garden.module.css";

const origins = [[253, 330], [232, 321], [196, 343], [238, 236], [229, 233], [210, 278]];
const labels: Record<string, string> = {
  resting: "The bird is resting on the workshop roof.",
  alert: "The bird has noticed you.",
  leaving: "The bird takes flight into the garden.",
  away: "The perch is empty. The bird will return shortly.",
  returning: "The bird is flying back to the workshop.",
  landing: "The bird is settling onto the roof.",
};

export default function PaintedGarden({ paused }: { paused: boolean }) {
  const worldRef = useRef<HTMLDivElement>(null);
  const paintingRef = useRef<HTMLImageElement>(null);
  const plateRef = useRef<HTMLImageElement>(null);
  const spriteRef = useRef<HTMLDivElement>(null);
  const perchRef = useRef<HTMLButtonElement>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const visitRef = useRef(new BirdVisit());

  useEffect(() => {
    const world = worldRef.current;
    const painting = paintingRef.current;
    const plate = plateRef.current;
    const sprite = spriteRef.current;
    const perch = perchRef.current;
    const status = statusRef.current;
    const scene = world?.parentElement;
    if (!world || !painting || !plate || !sprite || !perch || !status || !scene) return;

    const visit = visitRef.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    visit.reducedMotion = motion.matches;
    let ready = false;
    let disposed = false;
    let frameId = 0;
    let lastTime = 0;

    const render = () => {
      const bird = visit.state;
      const origin = origins[bird.pose];
      sprite.style.backgroundPosition = `${-(bird.pose % 3) * 512}px ${-Math.floor(bird.pose / 3) * 512}px`;
      sprite.style.transform = `translate(${bird.position.x}px, ${bird.position.y}px) rotate(${bird.angle}rad) scale(${bird.scale * bird.direction}, ${bird.scale}) translate(${-origin[0]}px, ${-origin[1]}px)`;
      sprite.style.opacity = String(bird.opacity);
      sprite.style.visibility = ready && bird.visible ? "visible" : "hidden";
      perch.disabled = !ready;
      perch.setAttribute("aria-disabled", String(!ready || paused || visit.active));
      world.dataset.birdPhase = ready ? bird.phase : "loading";
      if (ready && status.textContent !== labels[bird.phase]) status.textContent = labels[bird.phase];
    };

    const resize = () => {
      const transform = sceneTransform(scene.clientWidth, scene.clientHeight);
      world.style.transform = `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`;
      const anchor = toScreen(PERCH, transform);
      perch.style.left = `${anchor.x}px`;
      perch.style.top = `${anchor.y}px`;
    };

    const frame = (time: number) => {
      frameId = 0;
      visit.tick((time - lastTime) / 1000, paused || document.hidden);
      lastTime = time;
      render();
      if (visit.active && !paused && !document.hidden) frameId = requestAnimationFrame(frame);
    };

    const wake = () => {
      if (frameId || !ready || paused || document.hidden || !visit.active) return;
      lastTime = performance.now();
      frameId = requestAnimationFrame(frame);
    };

    const approach = () => {
      if (!ready || paused) return;
      visit.trigger();
      render();
      wake();
    };

    const enter = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !ready || paused) return;
      visit.proximity(true);
      render();
      wake();
    };
    const leave = () => visit.proximity(false);
    const keydown = (event: KeyboardEvent) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      if (!event.repeat) approach();
    };
    const visibility = () => {
      cancelAnimationFrame(frameId);
      frameId = 0;
      wake();
    };
    const preference = () => {
      visit.reducedMotion = motion.matches;
      visit.elapsed = null;
      render();
      visibility();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(scene);
    resize();
    perch.addEventListener("pointerenter", enter);
    perch.addEventListener("pointerleave", leave);
    perch.addEventListener("click", approach);
    perch.addEventListener("keydown", keydown);
    document.addEventListener("visibilitychange", visibility);
    motion.addEventListener("change", preference);

    const poses = new window.Image();
    poses.src = "/images/bird/bird-poses.png";
    Promise.all([painting.decode(), plate.decode(), poses.decode()]).then(() => {
      if (disposed) return;
      ready = true;
      plate.style.opacity = "1";
      render();
      wake();
    }).catch(() => {
      if (disposed) return;
      plate.style.opacity = "0";
      sprite.style.visibility = "hidden";
      perch.disabled = true;
      world.dataset.birdPhase = "unavailable";
      status.textContent = "The bird interaction could not load. The original garden is still here.";
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      observer.disconnect();
      perch.removeEventListener("pointerenter", enter);
      perch.removeEventListener("pointerleave", leave);
      perch.removeEventListener("click", approach);
      perch.removeEventListener("keydown", keydown);
      document.removeEventListener("visibilitychange", visibility);
      motion.removeEventListener("change", preference);
    };
  }, [paused]);

  return <>
    <div className={styles.world} ref={worldRef} data-bird-phase="loading">
      <Image ref={paintingRef} className={styles.painting} src="/images/bonsai-garden-rain.png"
        alt="A mature juniper bonsai on a moss-covered island in a rain-filled pond beside a working garden shed"
        width={1672} height={941} priority unoptimized />
      <Image ref={plateRef} className={styles.emptyPerch} src="/images/bird/empty-perch.png"
        alt="" aria-hidden="true" width={1672} height={941} unoptimized loading="eager" />
      <div ref={spriteRef} className={styles.bird} aria-hidden="true" />
    </div>
    <button ref={perchRef} className={styles.perch} type="button" disabled
      aria-label="Approach the bird on the workshop roof" aria-describedby="bird-invitation" />
    <p ref={statusRef} className={styles.srOnly} role="status">Preparing the perch.</p>
  </>;
}
