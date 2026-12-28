import { FLIGHT, type Flight } from '../game/flight';

export function drawFlight(canvas: HTMLCanvasElement, f: Flight) {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w || !h) return;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext('2d')!;
  const at = (y: number) => (1 - y) * h;
  const dot = (x: number, y: number, r: number, colour: string) => {
    ctx.beginPath();
    ctx.arc(x * w, at(y), r * h, 0, Math.PI * 2);
    ctx.fillStyle = colour;
    ctx.fill();
    ctx.lineWidth = 0.006 * h;
    ctx.strokeStyle = '#14101f';
    ctx.stroke();
  };

  ctx.fillStyle = '#17a9b8';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#3b3350';
  ctx.fillRect(0, at(FLIGHT.ground), w, h);
  // posts on the ground, to show the scrolling
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  for (let x = -(f.distance % 0.2); x < 1; x += 0.2) ctx.fillRect(x * w, at(FLIGHT.ground), 0.006 * w, h);
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  for (const y of [FLIGHT.floor, FLIGHT.ceiling]) ctx.fillRect(0, at(y), w, 2);

  for (const p of f.poos) {
    if (p.landed) {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.ellipse(p.x * w, at(p.y), 0.035 * h, 0.01 * h, 0, 0, Math.PI * 2);
      ctx.fill();
    } else dot(p.x, p.y, 0.018, '#fff');
  }
  dot(FLIGHT.x, f.y, 0.045, f.sinking ? '#ff6b5c' : '#fff4dc');
}
