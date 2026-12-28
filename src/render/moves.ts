// The four cards on the title screen: a player doing each move, with Geoff copying.
import { drawGeoff } from './art/geoff';
import { CREAM, INK, RED, ROSE, SKIN, YELLOW, flat, line, oval, shape, words, type Ctx } from './art/paint';
import { drawPoo } from './art/props';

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

export function drawMoves(canvases: HTMLCanvasElement[], time: number) {
  for (const canvas of canvases) {
    const c = canvas.getContext('2d')!;
    const move = canvas.dataset.move;
    c.clearRect(0, 0, canvas.width, canvas.height);
    const flap = Math.sin(time * 6);
    const arms = move === 'flap' ? flap * 0.85 : move === 'swoop' ? -1.25 : 0;
    const leg = move === 'poo' ? Math.min(1, Math.max(0, Math.sin(time * 2.5) * 2)) : 0;
    player(c, 100, arms, leg);

    const y = move === 'flap' ? 80 - flap * 10 : move === 'swoop' ? 70 + ((time * 70) % 90) : 80;
    c.save();
    c.translate(248, y);
    c.scale(0.6, 0.6);
    drawGeoff(c, 0, 0, {
      wing: move === 'swoop' ? 1.1 : arms,
      tank: 4,
      cocked: leg > 0.5,
      tilt: move === 'swoop' ? 0.45 : 0,
    });
    c.restore();
    if (move === 'flap') words(c, '▲', 300, 200 - flap * 8, 44, YELLOW);
    else if (move === 'glide') line(c, 'M196 150h60M214 172h72', 7, CREAM);
    else if (move === 'swoop') words(c, '▼', 310, 230, 44, YELLOW);
    else if (leg > 0.5) drawPoo(c, 232, 160 + ((time * 160) % 90));
  }
}
