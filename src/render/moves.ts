// The cards on the title screen: a player doing each move, with Geoff copying.
import { drawGeoff } from './art/geoff';
import { CREAM, INK, RED, ROSE, SKIN, YELLOW, flat, line, oval, shape, words, type Ctx } from './art/paint';
import { drawChips, drawPoo } from './art/props';

/** @param arms elevation in radians, up is positive. @param leg 0..1, how far the leg is lifted */
function player(c: Ctx, x: number, arms: number, leg: number) {
  c.save();
  c.translate(x, 270);
  const limb = (from: [number, number], to: [number, number], colour: string) => {
    const d = `M${from[0]} ${from[1]}L${Math.round(to[0])} ${Math.round(to[1])}`;
    line(c, d, 20);
    line(c, d, 11, colour);
  };
  limb([-14, -76], [-20, -4], '#6f7f56');
  limb([14, -76], [20 + leg * 34, -4 - leg * 40], '#6f7f56');
  for (const side of [-1, 1])
    limb([side * 20, -134], [side * (20 + Math.cos(arms) * 62), -134 - Math.sin(arms) * 62], SKIN);
  shape(c, 'M-26-146Q0-156 26-146L22-72H-22Z', RED, 5);
  shape(c, oval(0, -176, 27), SKIN, 5);
  shape(c, oval(0, -170, 8), ROSE, 3, 1);
  flat(c, oval(-10, -182, 3), INK);
  flat(c, oval(10, -182, 3), INK);
  line(c, 'M-10-160q10 8 20 0', 3);
  c.restore();
}

function gull(c: Ctx, x: number, y: number, wing: number, cocked = false, tilt = 0) {
  c.save();
  c.translate(x, y);
  c.scale(0.6, 0.6);
  drawGeoff(c, 0, 0, { wing, tank: 4, cocked, tilt });
  c.restore();
}

export function drawMoves(canvases: HTMLCanvasElement[], time: number) {
  for (const canvas of canvases) {
    const c = canvas.getContext('2d')!;
    const move = canvas.dataset.move;
    c.clearRect(0, 0, canvas.width, canvas.height);
    const flap = Math.sin(time * 6);
    const poo = move === 'low' || move === 'high';
    // one go at the move every 2.4 seconds
    const t = (time % 2.4) / 2.4;
    const arms = move === 'flap' ? flap * 0.85 : move === 'swoop' && t < 0.75 ? -1.25 : 0;
    const leg = poo && t > 0.2 && t < 0.55 ? 1 : 0;
    player(c, 90, arms, leg);

    if (move === 'flap') {
      gull(c, 248, 80 - flap * 10, arms);
      words(c, '▲', 300, 200 - flap * 8, 44, YELLOW);
    } else if (move === 'glide') {
      gull(c, 248, 80, 0);
      line(c, 'M196 150h60M214 172h72', 7, CREAM);
    } else if (move === 'swoop') {
      // down to the bag, then away with it
      const down = Math.min(1, t / 0.5);
      const up = Math.max(0, (t - 0.5) / 0.5);
      const x = 195 + t * 85;
      const y = 60 + down * down * 165 - up * 120;
      if (t < 0.5) drawChips(c, 240, 250);
      gull(c, x, y, t < 0.5 ? 1.1 : flap * 0.8, false, t < 0.5 ? 0.45 : -0.2);
      if (t >= 0.5) {
        drawChips(c, x + 55, y - 5);
        words(c, 'Chips!', 245, 280, 40, YELLOW);
      }
    } else {
      const from = move === 'low' ? 150 : 55;
      const fall = Math.min(1, Math.max(0, (t - 0.25) / 0.4));
      gull(c, 248, from, move === 'high' ? flap * 0.6 : 0, leg === 1);
      const blobs = move === 'low' ? 1 : 5;
      if (fall > 0 && fall < 1)
        for (let i = 0; i < blobs; i++) {
          const side = blobs === 1 ? 0 : (i / 4) * 2 - 1;
          drawPoo(c, 240 + side * 75 * fall, from + 50 + fall * fall * (235 - from) + (i % 2) * 14);
        }
      else if (t >= 0.65)
        for (let i = 0; i < blobs; i++)
          shape(c, oval(240 + (blobs === 1 ? 0 : (i / 4) * 150 - 75), 278, 16, 7), '#fff', 4, 1);
    }
  }
}
