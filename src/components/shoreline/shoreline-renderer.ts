import * as THREE from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { buildReedGeometry } from "./reed-geometry.mjs";
import { createReedClumps, ShorelineWeather } from "./shoreline-model.mjs";
import { visibleRipples } from "./shoreline-ripples.mjs";
import { createLandscape } from "./shoreline-landscape";
import { pigmentMaterial, pondShader } from "./shoreline-materials";

export function createShoreline(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setClearColor("#b9b399");
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, .1, 250);
  const model = new ShorelineWeather({ seed: 7, dropCount: 72 });
  const { landscape } = createLandscape();
  scene.add(landscape);

  const clumps = createReedClumps(73);
  const framingClumps = [
    { x: -3.4, z: 4.8, height: 2.7, spread: .65, lean: .8, seed: 816, tone: .2 },
    { x: -4.3, z: 4.1, height: 1.9, spread: .55, lean: .7, seed: 812, tone: .3 },
    { x: 7.8, z: 3.8, height: 2.3, spread: .75, lean: -.5, seed: 413, tone: .2 },
    { x: 8.4, z: 2.7, height: 1.9, spread: .7, lean: -.35, seed: 417, tone: .4 },
  ];
  const reeds = new THREE.Mesh(buildReedGeometry([...clumps, ...framingClumps]), pigmentMaterial("#344d40", true, true));
  reeds.name = "Individually curved reeds";
  reeds.frustumCulled = false;
  scene.add(reeds);

  const pond = new Reflector(new THREE.PlaneGeometry(180, 180), {
    textureWidth: 1024, textureHeight: 768, color: "#77817a", multisample: 0, shader: pondShader(),
  });
  pond.name = "Reflecting water surface";
  pond.rotateX(-Math.PI / 2);
  pond.position.y = -.015;
  scene.add(pond);
  const waterMaterial = pond.material as THREE.ShaderMaterial;

  const rainPositions = new Float32Array(model.drops.length * 6);
  const rainGeometry = new THREE.BufferGeometry();
  rainGeometry.setAttribute("position", new THREE.BufferAttribute(rainPositions, 3).setUsage(THREE.DynamicDrawUsage));
  const rain = new THREE.LineSegments(rainGeometry, new THREE.LineBasicMaterial({ color: "#e2dfc9", transparent: true, opacity: .29, depthWrite: false }));
  rain.name = "World-space rainfall";
  rain.frustumCulled = false;
  scene.add(rain);

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const raycaster = new THREE.Raycaster();
  const waterPlane = new THREE.Plane(new THREE.Vector3(0,1,0), .015);
  const hit = new THREE.Vector3();
  let frameId = 0, previous = 0, paused = false, disposed = false;
  let alternateView = false, view = 0, frames = 0;

  const cameraPosition = () => {
    const portrait = camera.aspect < 1;
    camera.position.set(3.8 + view * 2.2, 2.8 + view * .18, portrait ? 14 : 10);
    camera.lookAt(-1, .5, -6.5);
    camera.updateMatrixWorld();
  };
  const draw = () => {
    if (disposed) return;
    cameraPosition();
    scene.traverse((object) => {
      const material = (object as THREE.Mesh).material;
      if (material instanceof THREE.ShaderMaterial) {
        if (material.uniforms.uTime) material.uniforms.uTime.value = model.time;
        if (material.uniforms.uWind) material.uniforms.uWind.value = model.wind;
      }
    });
    const ripples = waterMaterial.uniforms.uRipples.value as THREE.Vector4[];
    const visible = visibleRipples(model.ripples, camera, ripples.length);
    ripples.forEach((r, i) => {
      const source = visible[i];
      if (source) r.set(source.x, source.z, source.radius, source.strength * (1-source.age/source.duration));
      else r.set(0,0,0,0);
    });
    model.drops.forEach((drop, i) => {
      const offset = i * 6;
      rainPositions.set([drop.x,drop.y,drop.z,drop.x-model.wind*.75*drop.length/drop.speed,drop.y+drop.length,drop.z], offset);
    });
    rainGeometry.attributes.position.needsUpdate = true;
    rain.visible = !motion.matches;
    renderer.render(scene, camera);
    canvas.dataset.ready = "true";
    canvas.dataset.time = model.time.toFixed(3);
    canvas.dataset.wind = model.wind.toFixed(3);
    canvas.dataset.impacts = String(model.impactCount);
    canvas.dataset.touches = String(model.touchCount);
    canvas.dataset.view = view.toFixed(3);
    canvas.dataset.frames = String(++frames);
    canvas.dataset.triangles = String(renderer.info.render.triangles);
    canvas.dataset.ripples = String(visible.length);
  };
  const frame = (now: number) => {
    frameId = 0;
    if (paused || document.hidden || motion.matches || disposed) return;
    const delta = Math.max(0, Math.min((now - previous) / 1000, .05));
    previous = now;
    model.tick(delta);
    view = THREE.MathUtils.damp(view, Number(alternateView), 3, delta);
    draw();
    frameId = requestAnimationFrame(frame);
  };
  const wake = () => {
    if (frameId || disposed || paused || document.hidden || motion.matches) return;
    previous = performance.now();
    frameId = requestAnimationFrame(frame);
  };
  const resize = () => {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    camera.aspect = bounds.width / bounds.height;
    camera.updateProjectionMatrix();
    renderer.setSize(bounds.width, bounds.height, false);
    draw();
  };
  const preference = () => {
    cancelAnimationFrame(frameId);
    frameId = 0;
    draw();
    wake();
  };
  const splash = (event: PointerEvent) => {
    if (paused) return;
    const bounds = canvas.getBoundingClientRect();
    raycaster.setFromCamera(new THREE.Vector2((event.clientX-bounds.left)/bounds.width*2-1,1-(event.clientY-bounds.top)/bounds.height*2),camera);
    if (raycaster.ray.intersectPlane(waterPlane,hit)) {
      const obstruction = raycaster.intersectObjects(landscape.children,true)[0];
      if (!obstruction || obstruction.distance > camera.position.distanceTo(hit)) model.splash(hit.x,hit.z,1.8);
    }
    draw();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  canvas.addEventListener("pointerdown", splash);
  motion.addEventListener("change", preference);
  document.addEventListener("visibilitychange", preference);
  resize();
  wake();

  return {
    pause(value: boolean) {
      paused = value;
      cancelAnimationFrame(frameId);
      frameId = 0;
      draw();
      wake();
    },
    gust() { if (!paused && !motion.matches) model.gust(); },
    shift() {
      alternateView = !alternateView;
      if (paused || motion.matches) { view = Number(alternateView); draw(); }
    },
    destroy() {
      disposed = true;
      cancelAnimationFrame(frameId);
      observer.disconnect();
      canvas.removeEventListener("pointerdown", splash);
      motion.removeEventListener("change", preference);
      document.removeEventListener("visibilitychange", preference);
      pond.dispose();
      const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>();
      scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (mesh.geometry) geometries.add(mesh.geometry);
        if (mesh.material) (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach(m => materials.add(m));
      });
      geometries.forEach(g => g.dispose());
      materials.forEach(m => m.dispose());
      renderer.dispose();
    },
  };
}
