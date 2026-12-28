// Things in Geoff's way, things to eat and what he leaves behind.
import { CREAM, INK, RED, YELLOW, line, oval, shape, words, type Ctx } from './paint';

const IRON = '#24403f';

/** @param top screen y of the lamp's cap, @param foot screen y of the pavement */
export function drawLamppost(c: Ctx, x: number, top: number, foot: number) {
  c.save();
  c.translate(x, 0);
  c.fillStyle = IRON;
  c.strokeStyle = INK;
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(-6, top + 66);
  c.lineTo(6, top + 66);
  c.lineTo(11, foot);
  c.lineTo(-11, foot);
  c.closePath();
  c.fill();
  c.stroke();
  c.translate(0, foot);
  shape(c, 'M-24-20h48v22h-48Z', IRON, 5);
  c.translate(0, top - foot);
  line(c, 'M0 86q-34-6-34-30M0 86q34-6 34-30', 6);
  shape(c, 'M-22 66L-30 14H30L22 66Z', '#ffe08a', 5);
  shape(c, 'M-38 14q38-42 76 0Z', IRON, 5);
  shape(c, oval(0, -14, 8), YELLOW, 4);
  c.restore();
}

/** @param bottom screen y of the lowest flag tip */
export function drawBunting(c: Ctx, x: number, half: number, bottom: number) {
  const top = bottom - 74;
  const sag = 16;
  const at = (t: number) => [x - half + 2 * half * t, top - sag + 4 * sag * t * (1 - t)];
  c.lineCap = 'round';
  c.strokeStyle = INK;
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(x - half, 0);
  c.lineTo(...(at(0) as [number, number]));
  c.quadraticCurveTo(x, top + sag, ...(at(1) as [number, number]));
  c.lineTo(x + half, 0);
  c.stroke();
  for (let i = 0; i < 6; i++) {
    const [x1, y1] = at(i / 6 + 0.01);
    const [x2, y2] = at((i + 1) / 6 - 0.01);
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.lineTo((x1 + x2) / 2 - 3, (y1 + y2) / 2 + 62);
    c.closePath();
    c.fillStyle = [RED, YELLOW, CREAM][i % 3];
    c.fill();
    c.lineWidth = 4;
    c.lineJoin = 'round';
    c.stroke();
  }
}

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

/** where it will land; red and throbbing when somebody is there */
export function drawMarker(c: Ctx, x: number, y: number, onTarget: boolean, time: number) {
  const k = onTarget ? 1.2 + Math.sin(time * 18) * 0.2 : 0.85;
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  line(c, oval(0, 0, 44, 15), 14);
  line(c, oval(0, 0, 44, 15), 7, onTarget ? '#ff5a46' : CREAM);
  if (onTarget) line(c, 'M-68-6l16 5M68-6l-16 5M0-36v12', 6, CREAM);
  c.restore();
}

/** one of the five on-screen tank icons */
export function drawDrop(c: Ctx, x: number, y: number, full: boolean) {
  c.save();
  c.translate(x, y);
  shape(c, 'M0-22C4-10 17-3 17 9C17 33-17 33-17 9C-17-3-4-10 0-22Z', full ? '#fff' : '#3a7f8f', 5, 1);
  c.restore();
}

export function drawFeather(c: Ctx, x: number, y: number, turn: number) {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  shape(c, 'M-18 0Q-4-10 18-2Q2 10-18 0Z', '#fff', 3, 1);
  line(c, 'M-22 1L10 0', 2);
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
