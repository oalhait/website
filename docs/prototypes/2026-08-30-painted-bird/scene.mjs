import { BirdVisit, PERCH, sceneTransform, toScreen } from './bird-model.mjs';

const garden = document.querySelector('#garden');
const world = document.querySelector('#world');
const sprite = document.querySelector('#bird');
const perch = document.querySelector('#perch');
const visitButton = document.querySelector('#visit');
const pauseButton = document.querySelector('#pause');
const status = document.querySelector('#status');
const invitation = document.querySelector('#invitation');
const canvas = document.querySelector('#rain');
const context = canvas.getContext('2d');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const forcedReducedMotion = new URLSearchParams(location.search).get('motion') === 'reduce';
const isReducedMotion = () => motion.matches || forcedReducedMotion;
const bird = new BirdVisit(isReducedMotion());
const origins = [[253,330], [232,321], [196,343], [238,236], [229,233], [210,278]];
let transform;
let width = 0;
let height = 0;
let paused = false;
let ready = false;
let lastTime = 0;
let frameId = 0;
let rainTime = 0;
let drops = [];
let phase = '';

function resize() {
  width = garden.clientWidth;
  height = garden.clientHeight;
  transform = sceneTransform(width, height);
  world.style.transform = `translate(${transform.x}px,${transform.y}px) scale(${transform.scale})`;
  const anchor = toScreen(PERCH, transform);
  perch.style.left = `${anchor.x}px`;
  perch.style.top = `${anchor.y}px`;
  const ratio = Math.min(devicePixelRatio || 1, 1.6);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  drops = Array.from({ length: Math.min(180, Math.round(width * height / 7000)) }, () => ({
    x: Math.random() * (width + 80), y: Math.random() * height,
    speed: 560 + Math.random() * 650, length: 10 + Math.random() * 24,
    opacity: 0.12 + Math.random() * 0.28,
  }));
  renderBird();
  renderRain(0);
}

function renderBird() {
  const state = bird.state;
  const origin = origins[state.pose];
  sprite.style.backgroundPosition = `${-(state.pose % 3) * 512}px ${-Math.floor(state.pose / 3) * 512}px`;
  sprite.style.transform = `translate(${state.position.x}px,${state.position.y}px) rotate(${state.angle}rad) scale(${state.scale * state.direction},${state.scale}) translate(${-origin[0]}px,${-origin[1]}px)`;
  sprite.style.opacity = state.opacity;
  sprite.style.visibility = ready && state.visible ? 'visible' : 'hidden';
  if (phase === state.phase) return;
  phase = state.phase;
  garden.dataset.phase = phase;
  garden.dataset.visits = bird.visits;
  visitButton.disabled = !ready || bird.active || paused;
  perch.setAttribute('aria-disabled', String(bird.active || paused));
  const labels = {
    resting: bird.visits ? 'The bird is back on its perch.' : 'The bird is resting on the workshop roof.',
    alert: 'The bird has noticed you.',
    leaving: 'The bird takes flight into the garden.',
    away: 'The perch is empty. The bird will return shortly.',
    returning: 'The bird is flying back to the workshop.',
    landing: 'The bird is settling onto the roof.',
  };
  status.textContent = labels[phase];
  if (phase === 'alert') invitation.textContent = 'It noticed you.';
  if (phase === 'away') invitation.textContent = 'A moment away. It will return.';
  if (phase === 'resting' && bird.visits) {
    invitation.textContent = 'Back on its perch. Give it a little space, then approach again.';
    visitButton.textContent = 'Approach again';
  }
}

function renderRain(delta) {
  rainTime += delta;
  const wind = 0.075 + Math.sin(rainTime / 12.7) * 0.028;
  context.clearRect(0, 0, width, height);
  for (const drop of drops) {
    drop.y += drop.speed * delta;
    drop.x -= drop.speed * wind * delta;
    if (drop.y > height + 30 || drop.x < -40) {
      drop.y = -40;
      drop.x = Math.random() * (width + 80);
    }
    context.strokeStyle = `rgba(222,224,207,${drop.opacity})`;
    context.lineWidth = 0.7;
    context.beginPath();
    context.moveTo(drop.x, drop.y);
    context.lineTo(drop.x - drop.length * wind, drop.y + drop.length);
    context.stroke();
  }
  for (let ring = 0; ring < 12; ring++) {
    const age = (rainTime * 0.65 + ring * 0.373) % 1;
    const point = toScreen({ x: 210 + (ring * 131) % 1220, y: 610 + (ring * 73) % 310 }, transform);
    if (point.x > toScreen({ x: 580, y: 0 }, transform).x && point.x < toScreen({ x: 1250, y: 0 }, transform).x && point.y < toScreen({ x: 0, y: 835 }, transform).y) continue;
    context.strokeStyle = `rgba(223,223,199,${Math.sin(age * Math.PI) * 0.24})`;
    context.beginPath();
    context.ellipse(point.x, point.y, age * 20 * transform.scale, age * 5 * transform.scale, 0, 0, Math.PI * 2);
    context.stroke();
  }
}

function frame(time) {
  frameId = 0;
  const delta = Math.max(0, Math.min((time - lastTime) / 1000, 0.05));
  lastTime = time;
  bird.tick(delta, paused || document.hidden);
  renderBird();
  if (!paused && !document.hidden && !isReducedMotion()) renderRain(delta);
  if (!paused && !document.hidden && (!isReducedMotion() || bird.active)) frameId = requestAnimationFrame(frame);
}

function wake() {
  if (frameId || !ready || paused || document.hidden) return;
  lastTime = performance.now();
  frameId = requestAnimationFrame(frame);
}

function approach() {
  if (!ready || paused) return;
  bird.trigger();
  renderBird();
  wake();
}

perch.addEventListener('pointerenter', event => {
  if (event.pointerType !== 'mouse' || paused || !ready) return;
  bird.proximity(true);
  renderBird();
  wake();
});
perch.addEventListener('pointerleave', () => bird.proximity(false));
perch.addEventListener('click', approach);
perch.addEventListener('keydown', event => {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  event.preventDefault();
  if (!event.repeat) approach();
});
visitButton.addEventListener('click', approach);
pauseButton.addEventListener('click', () => {
  paused = !paused;
  garden.dataset.paused = String(paused);
  pauseButton.setAttribute('aria-pressed', String(paused));
  pauseButton.textContent = paused ? 'Resume scene' : 'Pause scene';
  visitButton.disabled = !ready || bird.active || paused;
  perch.setAttribute('aria-disabled', String(bird.active || paused));
  if (paused) {
    cancelAnimationFrame(frameId);
    frameId = 0;
  } else wake();
});
motion.addEventListener('change', () => {
  bird.reducedMotion = isReducedMotion();
  bird.elapsed = null;
  renderBird();
  wake();
});
document.addEventListener('visibilitychange', () => {
  cancelAnimationFrame(frameId);
  frameId = 0;
  wake();
});
window.addEventListener('resize', resize);

resize();
const poses = new Image();
poses.src = './assets/bird-poses.png';
try {
  await Promise.all([document.querySelector('#painting').decode(), document.querySelector('#clean-perch').decode(), poses.decode()]);
  ready = true;
  document.querySelector('#clean-perch').style.opacity = '1';
  perch.disabled = false;
  visitButton.disabled = false;
  phase = '';
  renderBird();
  if (isReducedMotion()) invitation.textContent = 'Approach the bird. Reduced motion is on.';
  else wake();
} catch {
  invitation.textContent = 'The bird study could not load. Refresh to try again.';
  status.textContent = invitation.textContent;
}
