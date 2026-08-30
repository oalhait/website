import { ISLAND_POLYGON, POND_POLYGON } from './pond-model.mjs';

function waterPath(context) {
  context.beginPath();
  for (const polygon of [POND_POLYGON, ISLAND_POLYGON]) {
    polygon.forEach(([x, y], index) => index ? context.lineTo(x, y) : context.moveTo(x, y));
    context.closePath();
  }
}

export function paintPond(context, image, time, ripples, reducedMotion) {
  context.clearRect(0, 0, 1672, 941);
  context.save();
  waterPath(context);
  context.clip('evenodd');
  context.drawImage(image, 0, 0, 1672, 941);
  if (!reducedMotion) {
    for (let y = 548; y < 941; y += 5) {
      const drift = Math.sin(y * 0.045 + time * 0.8) * Math.sin(y * 0.017 - time * 0.3) * 1.6;
      context.drawImage(image, 0, y, 1672, Math.min(5, 941 - y), drift, y, 1672, Math.min(5, 941 - y));
    }
  }
  for (const ripple of ripples) {
    const progress = Math.min(ripple.age / ripple.duration, 1);
    const fade = Math.sin(progress * Math.PI) * Math.min(ripple.strength, 1.5);
    const radius = Math.max(0.1, ripple.radius);
    const depth = Math.max(0, Math.min(1, (ripple.y - 550) / 391));
    const flatten = 0.18 + depth * 0.11;
    if (ripple.source === 'pointer' && radius > 2) {
      context.save();
      context.beginPath();
      context.ellipse(ripple.x, ripple.y, radius, radius * flatten, 0, 0, Math.PI * 2);
      context.clip();
      const shift = Math.sin(progress * Math.PI * 3) * 3 * (1 - progress);
      context.drawImage(image, ripple.x - radius, ripple.y - radius * flatten, radius * 2, radius * flatten * 2,
        ripple.x - radius + shift, ripple.y - radius * flatten, radius * 2, radius * flatten * 2);
      context.restore();
    }
    context.lineWidth = 0.75 + depth * 0.35;
    context.strokeStyle = `rgba(218, 214, 184, ${fade * 0.48})`;
    context.beginPath();
    context.ellipse(ripple.x, ripple.y, radius, radius * flatten, -0.025, 0.12, Math.PI * 1.8);
    context.stroke();
    context.strokeStyle = `rgba(30, 48, 45, ${fade * 0.26})`;
    context.beginPath();
    context.ellipse(ripple.x, ripple.y + 1.3, radius * 0.93, radius * flatten * 0.93, -0.025, Math.PI * 0.25, Math.PI * 1.5);
    context.stroke();
    if (progress < 0.14) {
      context.strokeStyle = `rgba(222, 219, 196, ${(1 - progress / 0.14) * 0.6})`;
      context.beginPath();
      context.moveTo(ripple.x - 1.5, ripple.y);
      context.lineTo(ripple.x, ripple.y - (2 + depth * 4) * (1 - progress / 0.14));
      context.lineTo(ripple.x + 1.5, ripple.y);
      context.stroke();
    }
  }
  context.restore();
}

export function paintRain(context, drops, reducedMotion) {
  context.clearRect(0, 0, 1672, 941);
  if (reducedMotion) return;
  context.lineCap = 'round';
  for (const drop of drops) {
    context.strokeStyle = `rgba(218, 221, 206, ${drop.opacity})`;
    context.lineWidth = 0.55 + drop.depth * 0.55;
    context.beginPath();
    context.moveTo(drop.x + drop.length * 0.08, drop.y - drop.length);
    context.lineTo(drop.x, drop.y);
    context.stroke();
  }
}
