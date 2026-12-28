// The postcard, in motion (see art/still-frame.png).
import { DURATION } from '../game/course';
import { FLIGHT } from '../game/flight';
import { RULES, type Game } from '../game/game';
import { drawGeoff } from './art/geoff';
import { YELLOW, bubble, words } from './art/paint';
import { drawIceCreamLady, drawSunbather } from './art/people';
import { drawBunting, drawChips, drawDrop, drawFeather, drawLamppost, drawMarker, drawPoo, drawSplat } from './art/props';
import { drawStroller } from './art/stroller';
import { H, W, drawChipShop, drawPaper, drawTown } from './art/town';

const X = (x: number) => x * W;
const Y = (y: number) => (1 - y) * H;

/** what each of them says, where the bubble sits from their feet, and where its tail ends */
const REPLIES = {
  stroller: { say: 'Oi!!', w: 140, at: [-120, -250], tip: [-45, -188], size: 60 },
  sunbather: { say: 'Well, I never!', w: 290, at: [150, -210], tip: [50, -135], size: 46 },
  icecream: { say: 'My best hat!', w: 260, at: [200, -330], tip: [70, -215], size: 46 },
};

/** @param arms the player's wrist height, so that Geoff's wings copy them */
export function drawGame(canvas: HTMLCanvasElement, g: Game, arms: number | null = null) {
  if (canvas.width !== W) {
    canvas.width = W;
    canvas.height = H;
  }
  const c = canvas.getContext('2d')!;
  const ground = Y(FLIGHT.ground);
  drawTown(c, g.distance, g.time);

  // where Geoff's feet rest, which depends on how full he is
  const feet = (48 + g.tank * 9 + 46) * 0.6;
  const shop = g.screenX(g.chipShop);
  if (shop < 1.3) drawChipShop(c, X(shop), Y(RULES.roof) + feet, ground);

  for (const thing of g.things) {
    const { item } = thing;
    const x = g.itemX(item);
    if (x < -0.2 || x > 1.2) continue;
    if (item.type === 'lamppost') drawLamppost(c, X(x), Y(item.top), ground);
    else if (item.type === 'bunting') drawBunting(c, X(x), X(RULES.buntingHalf + 0.012), Y(RULES.buntingBottom - 0.008));
    else if (item.type === 'chips') {
      if (!thing.done) drawChips(c, X(x), Y(RULES.chipY + Math.sin(g.time * 4 + item.at) * 0.006));
    } else {
      const hitFor = thing.hitAt === undefined ? null : g.time - thing.hitAt;
      const time = g.time + item.at;
      if (item.kind === 'stroller') drawStroller(c, X(x), ground, time, hitFor);
      else if (item.kind === 'sunbather') drawSunbather(c, X(x), ground, time, hitFor);
      else drawIceCreamLady(c, X(x), ground, time, hitFor, !!thing.cone);
      if (hitFor !== null && hitFor < 1.6) {
        const r = REPLIES[item.kind];
        const say = thing.cone ? 'Not the flake!' : r.say;
        bubble(c, X(x) + r.at[0], ground + r.at[1], r.w, 70, X(x) + r.tip[0], ground + r.tip[1], say, r.size);
      }
    }
  }

  for (const e of g.effects) {
    const x = X(g.screenX(e.world));
    const age = g.time - e.born;
    // people wear their own
    if (e.kind === 'splat' && !e.on) drawSplat(c, x, Y(e.y));
    else if (e.kind === 'feathers')
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        drawFeather(c, x + Math.cos(a) * age * 220, Y(e.y) + Math.sin(a) * age * 180 + age * age * 120, a + age * 6);
      }
  }

  if (g.state === 'flying') {
    const aim = g.aim();
    drawMarker(c, X(aim.x), ground, aim.onTarget, g.time);
  }
  for (const drop of g.drops) drawPoo(c, X(FLIGHT.x), Y(drop.y));

  const flapping = g.flight.vy > 0.1;
  // a dive holds the wings up and back
  const wing =
    g.state !== 'flying' ? 0.9 : arms !== null ? wingAngle(arms) : flapping ? Math.sin(g.time * 22) * 0.9 : g.flight.sinking ? 1.1 : 0.1;
  // near the ceiling, ease him down so that the screen edge does not cut him off
  const drawnY = g.flight.y < 0.82 ? g.flight.y : 0.82 + (g.flight.y - 0.82) * 0.3;
  drawGeoff(c, X(FLIGHT.x), Y(drawnY), {
    wing,
    tank: g.tank,
    cocked: g.time - g.pooedAt < 0.45,
    tilt: g.wobbling ? Math.sin(g.time * 40) * 0.35 : 0,
    faded: g.time < g.immuneUntil && !g.autopilot && Math.floor(g.time * 12) % 2 === 1,
  });

  for (const e of g.effects) {
    const age = g.time - e.born;
    if (e.kind === 'shout') words(c, e.text!, X(FLIGHT.x + 0.05) + 40, Y(e.y) - age * 50, 46);
    else if (e.kind === 'caption') {
      // only the points: the words are in the bubble
      words(c, e.text!.slice(e.text!.lastIndexOf('+')), X(g.screenX(e.world)), Y(e.y) - 70 - age * 80, 52, YELLOW);
    }
  }

  drawPaper(c);
  words(c, String(g.score), 56, 112, 84, undefined, 'left');
  if (g.streak > 1) words(c, `${g.streak} in a row!`, 62, 160, 38, YELLOW, 'left');
  for (let i = 0; i < RULES.tank; i++) drawDrop(c, W - 310 + i * 56, 72, i < g.tank);
  words(c, g.place, W / 2, 80, 46);
  c.fillStyle = '#f6ead0';
  c.fillRect(W / 2 - 160, 98, 320, 14);
  c.fillStyle = YELLOW;
  c.fillRect(W / 2 - 160, 98, 320 * Math.min(1, g.time / DURATION), 14);
  c.strokeStyle = '#1d1430';
  c.lineWidth = 4;
  c.strokeRect(W / 2 - 160, 98, 320, 14);
}

/** Wing elevation from wrist height, so that arms up is wings up. */
export const wingAngle = (wrist: number) => Math.max(-1.1, Math.min(1.1, wrist));

