"use client";

import { useEffect, useRef } from "react";
import { RainPond } from "./pond-model.mjs";
import PondSurface from "./pond-surface";
import Rainfall from "./rainfall";
import RoofRunoff from "./roof-runoff";
import { RoofWater } from "./roof-model.mjs";
import { paintRoofWater } from "./roof-renderer.mjs";
import { paintPond, paintRain } from "./water-renderer.mjs";
import styles from "../living-garden.module.css";

export default function WaterSystem({ paused }: { paused: boolean }) {
  const pondRef = useRef<HTMLCanvasElement>(null);
  const rainRef = useRef<HTMLCanvasElement>(null);
  const roofRef = useRef<HTMLCanvasElement>(null);
  const roofPlateRef = useRef<HTMLImageElement>(null);
  const keyboardRef = useRef<HTMLButtonElement>(null);
  const modelRef = useRef<RainPond | null>(null);
  const roofModelRef = useRef<RoofWater | null>(null);

  useEffect(() => {
    const pond = pondRef.current;
    const rain = rainRef.current;
    const keyboard = keyboardRef.current;
    const world = pond?.parentElement;
    const pondContext = pond?.getContext("2d");
    const rainContext = rain?.getContext("2d");
    const roof = roofRef.current;
    const roofPlate = roofPlateRef.current;
    const roofContext = roof?.getContext("2d");
    if (!pond || !rain || !world || !keyboard || !pondContext || !rainContext) return;
    const model = modelRef.current ??= new RainPond({ dropCount: 42 });
    const roofModel = roofModelRef.current ??= new RoofWater();
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const image = new window.Image();
    let ready = false;
    let roofReady = false;
    let disposed = false;
    let frameId = 0;
    let previous = 0;

    const draw = () => {
      if (!ready) return;
      paintPond(pondContext, image, model.time, model.ripples, motion.matches);
      paintRain(rainContext, model.drops, motion.matches);
      if (roofReady && roofContext && roof) {
        paintRoofWater(roofContext, roofModel, motion.matches);
        roof.dataset.time = roofModel.time.toFixed(3);
        roof.dataset.drops = String(roofModel.drops.length);
        roof.dataset.impacts = String(roofModel.impactCount);
        roof.dataset.motion = motion.matches ? "reduced" : paused ? "paused" : "running";
      }
      pond.dataset.impacts = String(model.impactCount);
      pond.dataset.touches = String(model.touchCount);
      pond.dataset.ripples = String(model.ripples.length);
      pond.dataset.time = model.time.toFixed(3);
      keyboard.disabled = paused;
    };
    const frame = (time: number) => {
      frameId = 0;
      const delta = (time - previous) / 1000;
      const options = { paused: paused || document.hidden, reducedMotion: motion.matches };
      model.tick(delta, options);
      if (roofReady) {
        for (const impact of roofModel.tick(delta, options)) {
          model.splash(impact.x, impact.y, { strength: impact.strength, source: "roof" });
        }
      }
      previous = time;
      draw();
      if (!paused && !document.hidden && !motion.matches) frameId = requestAnimationFrame(frame);
    };
    const wake = () => {
      if (frameId || !ready || paused || document.hidden || motion.matches) return;
      previous = performance.now();
      frameId = requestAnimationFrame(frame);
    };
    const disturbance = (event: PointerEvent) => {
      if (!ready || paused) return;
      if (event.target instanceof Element && event.target.closest("button")) return;
      const bounds = world.getBoundingClientRect();
      const x = (event.clientX - bounds.left) * 1672 / bounds.width;
      const y = (event.clientY - bounds.top) * 941 / bounds.height;
      if (model.splash(x, y, { strength: 2.2, source: "pointer" })) draw();
    };
    const keyboardDisturbance = () => {
      if (!ready || paused) return;
      model.splash(1040, 880, { strength: 2.2, source: "pointer" });
      draw();
    };
    const visibility = () => {
      cancelAnimationFrame(frameId);
      frameId = 0;
      draw();
      wake();
    };
    world.addEventListener("pointerdown", disturbance);
    keyboard.addEventListener("click", keyboardDisturbance);
    document.addEventListener("visibilitychange", visibility);
    motion.addEventListener("change", visibility);
    roofPlate?.decode().then(() => {
      if (disposed || !roof || !roofContext) return;
      roofReady = true;
      roofPlate.style.opacity = "1";
      roof.dataset.ready = "true";
      draw();
    }).catch(() => {
      if (disposed || !roof) return;
      roof.dataset.ready = "false";
    });
    image.src = "/images/pond/quiet-water.png";
    image.decode().then(() => {
      if (disposed) return;
      ready = true;
      pond.dataset.ready = "true";
      draw();
      wake();
    }).catch(() => {
      if (disposed) return;
      pond.dataset.ready = "false";
      keyboard.disabled = true;
    });
    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      world.removeEventListener("pointerdown", disturbance);
      keyboard.removeEventListener("click", keyboardDisturbance);
      document.removeEventListener("visibilitychange", visibility);
      motion.removeEventListener("change", visibility);
    };
  }, [paused]);

  return <>
    <PondSurface canvasRef={pondRef} />
    <Rainfall canvasRef={rainRef} />
    <RoofRunoff canvasRef={roofRef} plateRef={roofPlateRef} />
    <button ref={keyboardRef} className={styles.pondKeyboard} type="button" disabled>Disturb the pond</button>
  </>;
}
