// Things to eat and what he leaves behind.
import { CREAM, INK, RED, YELLOW, line, oval, shape, words, type Ctx } from './paint';

export function drawChips(c: Ctx, x: number, y: number) {
  c.save();
  c.translate(x, y);
  for (const d of ['M-24 0l-6-40 12-2 6 40Z', 'M-10 0l-2-50 13 0 0 50Z', 'M4 0l8-46 12 3-8 45Z', 'M16 0l16-34 10 6-15 32Z'])
    shape(c, d, '#ffd766', 4, 1);
  shape(c, 'M-36-10Q0 4 38-10L4 46Z', CREAM, 5);
  words(c, 'CHIPS', 1, 14, 17, RED);
  c.restore();
}

export function drawPoo(c: Ctx, x: number, y: number) {
  c.save();
  c.translate(x, y);
  line(c, 'M-15-46v20M0-58v26M15-42v18', 4, CREAM);
  shape(c, 'M0-28C5-14 17-7 16 4C16 25-16 25-16 4C-17-7-5-14 0-28Z', '#fff', 7, 1);
  line(c, 'M-8 4q1 8 9 10', 3, '#c5cbd4');
  c.restore();
}

export function drawSplat(c: Ctx, x: number, y: number) {
  c.save();
  c.translate(x, y);
  shape(c, 'M-50 0q6-20 26-10q2-24 22-10q16-20 24 4q30-6 24 12q18 8-8 12q-12 14-30 4q-18 12-32 0q-28 8-26-12Z', '#fff', 4, 1);
  c.restore();
}

/**
 * The splat zone painted on the pavement: exactly where the poo will land.
 * @param half half its width in pixels
 */
export function drawZone(c: Ctx, x: number, half: number, state: 'idle' | 'near' | 'now', time: number) {
  const colour = state === 'now' ? '#ff5a46' : state === 'near' ? YELLOW : CREAM;
  c.save();
  c.beginPath();
  c.rect(x - half, 816, half * 2, 64);
  c.fillStyle = colour;
  c.globalAlpha = state === 'now' ? 0.75 + Math.sin(time * 18) * 0.2 : state === 'near' ? 0.6 : 0.4;
  c.fill();
  c.globalAlpha = 1;
  c.lineWidth = 9;
  c.strokeStyle = INK;
  c.stroke();
  c.lineWidth = 5;
  c.strokeStyle = colour;
  c.stroke();
  c.restore();
}

/** a glow behind somebody who is in the zone */
export function drawGlow(c: Ctx, x: number, y: number, urgent: boolean) {
  c.save();
  c.translate(x, y - 105);
  c.scale(0.7, 1);
  const g = c.createRadialGradient(0, 0, 30, 0, 0, 160);
  g.addColorStop(0, urgent ? 'rgba(255,90,70,.95)' : 'rgba(255,220,90,.95)');
  g.addColorStop(1, urgent ? 'rgba(255,90,70,0)' : 'rgba(255,220,90,0)');
  c.fillStyle = g;
  c.fillRect(-160, -160, 320, 320);
  c.restore();
}

/** one of the five on-screen tank icons */
export function drawDrop(c: Ctx, x: number, y: number, full: boolean) {
  c.save();
  c.translate(x, y);
  shape(c, 'M0-22C4-10 17-3 17 9C17 33-17 33-17 9C-17-3-4-10 0-22Z', full ? '#fff' : '#3a7f8f', 5, 1);
  c.restore();
}

/** the Mayor's stand, in front of his legs. Drawn with its foot at (x, y). */
export function drawPodium(c: Ctx, x: number, y: number) {
  c.save();
  c.translate(x, y);
  shape(c, 'M-74 0L-62-78H62L74 0Z', '#8a5a3c', 6);
  shape(c, 'M-78-96H78V-76H-78Z', YELLOW, 6);
  words(c, 'MAYOR', 0, -26, 34, CREAM);
  c.restore();
}
