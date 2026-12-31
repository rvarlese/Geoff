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
 * Where it will land; red and throbbing when somebody is there.
 * @param reach extra half-width in pixels, as the splat grows with height
 */
export function drawMarker(c: Ctx, x: number, y: number, onTarget: boolean, time: number, reach: number) {
  const k = onTarget ? 1.2 + Math.sin(time * 18) * 0.2 : 0.85;
  const rx = Math.round(44 * k + reach);
  const ry = Math.round(15 * k);
  c.save();
  c.translate(x, y);
  line(c, oval(0, 0, rx, ry), 14);
  line(c, oval(0, 0, rx, ry), 7, onTarget ? '#ff5a46' : CREAM);
  if (onTarget) line(c, `M${-rx - 24} -6l16 5M${rx + 24} -6l-16 5M0 -36v12`, 6, CREAM);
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
