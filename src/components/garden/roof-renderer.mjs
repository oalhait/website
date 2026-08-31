import { EAVES } from './roof-model.mjs';

export function paintRoofWater(context, model, reducedMotion) {
  context.clearRect(0, 0, 1672, 941);
  if (reducedMotion) return;
  context.lineCap = 'round';
  EAVES.forEach((eave, index) => {
    const fullness = model.beading[index] / eave.interval;
    context.fillStyle = `rgba(217, 214, 186, ${0.25 + fullness * 0.28})`;
    context.beginPath();
    context.ellipse(eave.x, eave.y + 0.5 + fullness * 2.5,
      eave.width * (0.5 + fullness * 0.65), 0.7 + fullness * 3.1, 0, 0, Math.PI * 2);
    context.fill();
  });
  for (const drop of model.drops) {
    const length = Math.min(25, Math.max(3, drop.speed * 0.034));
    const top = Math.max(drop.originY, drop.y - length);
    context.lineWidth = drop.width * 0.9;
    context.strokeStyle = 'rgba(35, 48, 42, 0.25)';
    context.beginPath();
    context.moveTo(drop.x + 0.9, top);
    context.lineTo(drop.x + 0.9, drop.y);
    context.stroke();
    context.strokeStyle = 'rgba(220, 217, 192, 0.64)';
    context.beginPath();
    context.moveTo(drop.x, top);
    context.lineTo(drop.x, drop.y);
    context.stroke();
    context.fillStyle = 'rgba(228, 222, 199, 0.64)';
    context.beginPath();
    context.ellipse(drop.x, drop.y, drop.width * 0.75, drop.width * 1.7, 0, 0, Math.PI * 2);
    context.fill();
  }
}
