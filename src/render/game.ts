// Plain shapes: the postcard look arrives in M4, once the still frame is approved.
import { FLIGHT } from '../game/flight';
import { CONE, RULES, TARGETS, type Game } from '../game/game';
import { DURATION } from '../game/course';

const W = 1600;
const H = 900;
const INK = '#14101f';

/** @param arms the player's wrist height, so that Geoff's wings copy them */
export function drawGame(canvas: HTMLCanvasElement, g: Game, arms: number | null = null) {
  if (canvas.width !== W) {
    canvas.width = W;
    canvas.height = H;
  }
  const c = canvas.getContext('2d')!;
  const X = (x: number) => x * W;
  const Y = (y: number) => (1 - y) * H;
  const shape = (colour: string, path: () => void, line = 4) => {
    c.beginPath();
    path();
    c.fillStyle = colour;
    c.fill();
    c.lineWidth = line;
    c.strokeStyle = INK;
    c.stroke();
  };
  const oval = (colour: string, x: number, y: number, rx: number, ry: number, line = 4) =>
    shape(colour, () => c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2), line);
  const box = (colour: string, x: number, y: number, w: number, h: number) => shape(colour, () => c.rect(x, y, w, h));
  const words = (text: string, x: number, y: number, size: number, colour = '#fff4dc', align: CanvasTextAlign = 'center') => {
    c.font = `900 ${size}px system-ui, sans-serif`;
    c.textAlign = align;
    c.lineJoin = 'round';
    c.lineWidth = size / 5;
    c.strokeStyle = INK;
    c.strokeText(text, x, y);
    c.fillStyle = colour;
    c.fillText(text, x, y);
  };

  c.fillStyle = '#17a9b8';
  c.fillRect(0, 0, W, H);
  c.fillStyle = '#0f7d92';
  c.fillRect(0, Y(0.3), W, H * 0.2);
  c.fillStyle = '#3b3350';
  c.fillRect(0, Y(0.09), W, H * 0.09);
  c.fillStyle = 'rgba(255,255,255,.2)';
  for (let x = -(g.distance % 0.1); x < 1; x += 0.1) c.fillRect(X(x), Y(0.09), 6, H * 0.09);

  // chip shop, where the run ends
  const shop = g.screenX(g.chipShop);
  if (shop < 1.3) {
    box('#e8674f', X(shop - 0.09), Y(RULES.roof - 0.05), X(0.18), Y(FLIGHT.ground) - Y(RULES.roof - 0.05));
    box('#fff4dc', X(shop - 0.1), Y(RULES.roof - 0.045), X(0.2), H * 0.035);
    words('CHIPS', X(shop), Y(0.17), 60);
  }

  for (const thing of g.things) {
    const { item } = thing;
    const x = g.itemX(item);
    if (x < -0.15 || x > 1.15) continue;
    if (item.type === 'lamppost') {
      box('#2a2140', X(x) - 7, Y(item.top - 0.02), 14, Y(FLIGHT.ground) - Y(item.top - 0.02));
      oval('#ffc933', X(x), Y(item.top - 0.02), 24, 28);
    } else if (item.type === 'bunting') {
      const half = X(RULES.buntingHalf + 0.012);
      const top = Y(RULES.buntingBottom + 0.07);
      c.fillStyle = INK;
      c.fillRect(X(x) - half, 0, 4, top);
      c.fillRect(X(x) + half - 4, 0, 4, top);
      c.fillRect(X(x) - half, top, half * 2, 5);
      for (let i = 0; i < 6; i++) {
        const left = X(x) - half + (i * half) / 3;
        shape(['#ff6b5c', '#ffc933', '#fff4dc'][i % 3], () => {
          c.moveTo(left, top);
          c.lineTo(left + half / 3, top);
          c.lineTo(left + half / 6, Y(RULES.buntingBottom - 0.008));
          c.closePath();
        });
      }
    } else if (item.type === 'chips') {
      if (thing.done) continue;
      const y = Y(RULES.chipY + Math.sin(g.time * 4 + item.at) * 0.006);
      for (const [dx, dy] of [[-16, -34], [-4, -42], [10, -36], [18, -28]]) box('#ffd766', X(x) + dx, y + dy, 9, 36);
      shape('#fff4dc', () => {
        c.moveTo(X(x) - 30, y - 8);
        c.lineTo(X(x) + 30, y - 8);
        c.lineTo(X(x), y + 36);
        c.closePath();
      });
    } else {
      const spec = TARGETS[item.kind];
      const skin = '#f2b38f';
      const half = X(spec.half);
      const head = Y(spec.height - 0.03);
      if (item.kind === 'sunbather') {
        box('#fff4dc', X(x) - half, Y(0.065), half * 2, H * 0.015);
        oval(thing.done ? '#ff6b5c' : '#7d9bff', X(x) + 8, Y(0.08), half * 0.7, 20);
        oval(skin, X(x) - half + 20, Y(0.092), 22, 22);
      } else {
        const bob = item.kind === 'stroller' && !thing.done ? Math.abs(Math.sin(g.time * 7 + item.at)) * 8 : 0;
        box(item.kind === 'stroller' ? '#ffc933' : '#c78bd6', X(x) - half * 0.8, head + 14 - bob, half * 1.6, Y(FLIGHT.ground) - head - 14 + bob);
        oval(thing.done ? '#ff6b5c' : skin, X(x), head - bob, 30, 30);
        if (item.kind === 'icecream' && !thing.done) {
          const cx = X(x + CONE.dx);
          shape('#d99a4e', () => {
            c.moveTo(cx - 15, Y(0.165));
            c.lineTo(cx + 15, Y(0.165));
            c.lineTo(cx, Y(0.105));
            c.closePath();
          });
          oval('#ffd1dc', cx, Y(0.175), 17, 17);
        }
      }
    }
  }

  for (const e of g.effects) {
    const x = X(g.screenX(e.world));
    const age = g.time - e.born;
    if (e.kind === 'splat') {
      for (const [dx, dy, r] of [[0, 0, 24], [-26, 3, 11], [27, 1, 13], [8, -16, 9]]) oval('#fff', x + dx, Y(e.y) + dy, r, r * 0.55, 3);
    } else if (e.kind === 'feathers') {
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        oval('#fff', x + Math.cos(a) * age * 220, Y(e.y) + Math.sin(a) * age * 180 + age * age * 120, 14, 6, 2);
      }
    }
  }

  // landing marker
  if (g.state === 'flying') {
    const aim = g.aim();
    const pulse = aim.onTarget ? 1.25 + Math.sin(g.time * 18) * 0.25 : 1;
    c.beginPath();
    c.ellipse(X(aim.x), Y(FLIGHT.ground), 30 * pulse, 12 * pulse, 0, 0, Math.PI * 2);
    c.lineWidth = 10;
    c.strokeStyle = INK;
    c.stroke();
    c.lineWidth = 5;
    c.strokeStyle = aim.onTarget ? '#ff6b5c' : '#fff';
    c.stroke();
  }

  for (const drop of g.drops) oval('#fff', X(FLIGHT.x), Y(drop.y), 13, 18, 5);

  const flapping = g.flight.vy > 0.1;
  // the player's own arms when we can see them, otherwise a wing that follows the flight
  const wing =
    g.state !== 'flying' ? 0.9 : arms !== null ? wingAngle(arms) : flapping ? Math.sin(g.time * 22) * 0.9 : g.flight.sinking ? 1.1 : -0.1;
  drawGeoff(c, X(FLIGHT.x), Y(g.flight.y), g.tank, wing, {
    tilt: g.wobbling ? Math.sin(g.time * 40) * 0.35 : 0,
    faded: g.time < g.immuneUntil && !g.autopilot && Math.floor(g.time * 12) % 2 === 1,
  });

  for (const e of g.effects) {
    if (e.kind !== 'caption' && e.kind !== 'shout') continue;
    const x = e.kind === 'shout' ? FLIGHT.x + 0.05 : g.screenX(e.world);
    words(e.text!, X(x) + 20, Y(e.y) - (g.time - e.born) * 50, 44);
  }

  // on-screen information
  words(String(g.score), 40, 90, 80, '#fff4dc', 'left');
  if (g.streak > 1) words(`${g.streak} in a row`, 44, 140, 34, '#ffc933', 'left');
  for (let i = 0; i < RULES.tank; i++) oval(i < g.tank ? '#fff' : 'rgba(20,16,31,.3)', W - 280 + i * 55, 62, 17, 23, 5);
  words(g.place, W / 2, 62, 40);
  box('rgba(255,255,255,.35)', W / 2 - 200, 82, 400, 12);
  box('#ffc933', W / 2 - 200, 82, Math.max(1, 400 * Math.min(1, g.time / DURATION)), 12);
}

/** wing angle from wrist height: arms down droops it, arms up raises it */
export const wingAngle = (wrist: number) => Math.max(-1.1, Math.min(1.2, -wrist));

/** Geoff: his belly grows with the tank. */
export function drawGeoff(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  tank: number,
  wing: number,
  { tilt = 0, faded = false } = {},
) {
  const shape = (colour: string, path: () => void, line = 6) => {
    c.beginPath();
    path();
    c.fillStyle = colour;
    c.fill();
    c.lineWidth = line;
    c.strokeStyle = INK;
    c.stroke();
  };
  const oval = (colour: string, ox: number, oy: number, rx: number, ry: number, line = 6) =>
    shape(colour, () => c.ellipse(ox, oy, rx, ry, 0, 0, Math.PI * 2), line);
  const belly = 30 + tank * 4;
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  if (faded) c.globalAlpha = 0.45;
  oval('#fff', 0, 0, 58, belly);
  oval('#fff', 50, -belly * 0.75, 27, 25);
  shape(
    '#ffc933',
    () => {
      c.moveTo(72, -belly * 0.75 - 8);
      c.lineTo(112, -belly * 0.75 + 4);
      c.lineTo(72, -belly * 0.75 + 10);
      c.closePath();
    },
    4,
  );
  oval(INK, 56, -belly * 0.75 - 5, 5, 4, 0.1);
  c.translate(-8, -4);
  c.rotate(wing);
  oval('#c9d3e0', -30, 0, 52, 17);
  c.restore();
}
