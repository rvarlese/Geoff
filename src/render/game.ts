// The postcard, in motion (see art/still-frame.png).
import { DURATION } from '../game/course';
import { FLIGHT } from '../game/flight';
import { RULES, TARGETS, brollyIsDown, distanceAt, tier, zoneHalf, type Game } from '../game/game';
import { drawGeoff } from './art/geoff';
import { YELLOW, bubble, oval, shape, words } from './art/paint';
import { drawGranny, drawIceCreamLady, drawMum, drawPram, drawSunbather } from './art/people';
import { drawChips, drawDrop, drawGlow, drawZone, drawPodium, drawPoo, drawSplat } from './art/props';
import { drawSausage, drawStroller } from './art/stroller';
import { H, W, drawChipShop, drawPaper, drawTown } from './art/town';

const X = (x: number) => x * W;
const Y = (y: number) => (1 - y) * H;

/** what each of them says, where the bubble sits from their feet, and where its tail ends */
const REPLIES = {
  stroller: { say: 'Oi!!', w: 140, at: [-120, -250], tip: [-45, -188], size: 60 },
  sunbather: { say: 'Well, I never!', w: 290, at: [150, -210], tip: [50, -135], size: 46 },
  icecream: { say: 'My best hat!', w: 260, at: [200, -330], tip: [70, -215], size: 46 },
  muncher: { say: 'Oi!!', w: 140, at: [-120, -270], tip: [-45, -200], size: 60 },
  sausage: { say: 'Blimey!', w: 190, at: [160, -270], tip: [45, -200], size: 52 },
  umbrella: { say: 'How very dare you!', w: 340, at: [220, -270], tip: [45, -200], size: 44 },
  mayor: { say: 'Outrageous!', w: 270, at: [210, -330], tip: [60, -255], size: 52 },
  dad: { say: 'Steady on!', w: 220, at: [-150, -270], tip: [-40, -200], size: 44 },
  kid: { say: 'Waaah!', w: 170, at: [10, -410], tip: [0, -160], size: 48 },
  mum: { say: 'My perm!', w: 210, at: [170, -300], tip: [40, -200], size: 44 },
  pram: { say: 'Not the pram!', w: 280, at: [200, -280], tip: [70, -210], size: 46 },
  granny: { say: 'You little devil!', w: 320, at: [220, -270], tip: [45, -190], size: 44 },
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

  // the splat zone lies under everyone's feet; a falling poo keeps the one it was given
  const aim = g.state === 'flying' ? g.aim() : null;
  const next = g.countdown();
  if (aim) {
    for (const drop of g.drops)
      drawZone(c, X(g.screenX(distanceAt(drop.landAt))), X(zoneHalf(drop.from)), 'near', g.time);
    drawZone(c, X(aim.x), X(aim.half), aim.inside.length ? 'now' : next ? 'near' : 'idle', g.time);
  }

  // speech bubbles are drawn after Geoff, so that he never hides the words
  const bubbles: (() => void)[] = [];
  for (const thing of g.things) {
    const { item } = thing;
    const x = g.itemX(item);
    if (x < -0.2 || x > 1.2) continue;
    if (item.type === 'chips') {
      if (!thing.done) drawChips(c, X(x), Y(RULES.chipY + Math.sin(g.time * 4 + item.at) * 0.006));
    } else {
      // whichever happened to them last is what they are going on about
      const { hitAt, robbedAt } = thing;
      const since = Math.min(hitAt ?? Infinity, robbedAt ?? Infinity);
      const hitFor = since === Infinity ? null : g.time - since;
      const time = g.time + item.at;
      const splat = hitAt !== undefined;
      const holds = robbedAt === undefined;
      if (aim?.inside.includes(thing)) drawGlow(c, X(x), ground, true);
      if (item.kind === 'stroller') drawStroller(c, X(x), ground, time, hitFor);
      else if (item.kind === 'muncher') drawStroller(c, X(x), ground, time, hitFor, { splat, holds: holds ? 'chips' : null });
      else if (item.kind === 'sausage')
        drawStroller(c, X(x), ground, hitFor === null ? 0 : time, hitFor, { splat, holds: holds ? 'sausage' : null, hat: 'cap', shirt: '#3f6f9a' });
      else if (item.kind === 'umbrella') {
        const down = hitAt !== undefined || brollyIsDown(item, g.time);
        drawStroller(c, X(x), ground, hitFor === null ? 0 : time, hitFor, { splat, hat: 'bowler', shirt: '#6a5a8a', brolly: down ? 'down' : 'up' });
        if (thing.blockedAt !== undefined && g.time - thing.blockedAt < 1.4) {
          drawSplat(c, X(x) - 8, ground - 318);
          bubbles.push(() => bubble(c, X(x) + 200, ground - 240, 260, 70, X(x) + 40, ground - 190, 'Ha! Not today!', 44));
        }
      } else if (item.kind === 'mayor') {
        drawStroller(c, X(x), ground - 34, hitFor === null ? 0 : time, hitFor, { splat, hat: 'top', shirt: '#b8433a', chain: true });
        drawPodium(c, X(x), ground);
        if (hitFor === null && x < 0.9)
          bubbles.push(() => bubble(c, X(x) + 250, ground - 300, 360, 70, X(x) + 50, ground - 230, 'Ladies and gentlemen...', 42));
      }
      else if (item.kind === 'dad')
        drawStroller(c, X(x), ground, hitFor === null ? 0 : time, hitFor, { splat, hat: 'cap', shirt: '#d98a6a', trousers: '#4a5a8a' });
      else if (item.kind === 'kid')
      {
        // bouncing with glee until something happens
        const glee = hitFor === null && thing.giggledAt !== undefined ? Math.abs(Math.sin(time * 11)) * 12 : 0;
        const look = { splat, holds: holds ? ('icecream' as const) : null, crying: true, size: 0.62, hat: 'cap' as const };
        drawStroller(c, X(x), ground - glee, hitFor === null ? 0 : time, hitFor, { ...look, shirt: YELLOW, trousers: '#b8433a' });
        if (hitFor === null && thing.giggledAt !== undefined && g.time - thing.giggledAt < 1.2) {
          const at = X(x);
          bubbles.push(() => bubble(c, at + 110, ground - 230, 180, 60, at + 30, ground - 160, 'Tee hee!', 40));
        }
      }
      else if (item.kind === 'mum') drawMum(c, X(x), ground, hitFor, splat);
      else if (item.kind === 'granny') drawGranny(c, X(x), ground, time, hitFor);
      else if (item.kind === 'pram')
        drawPram(c, X(x), ground, time, hitFor, () =>
          drawStroller(c, X(x) + 62, ground, time, hitFor, { splat: false, hat: 'bowler', shirt: '#8fb8a8', trousers: '#5a4a6a' }),
        );
      else if (item.kind === 'sunbather') drawSunbather(c, X(x), ground, time, hitFor);
      else drawIceCreamLady(c, X(x), ground, time, hitFor, !!thing.cone, splat, holds);

      const latest = Math.max(hitAt ?? -Infinity, robbedAt ?? -Infinity);
      // nobody speaks from off the screen
      if (g.time - latest < 1.6 && x > 0) {
        const r = REPLIES[item.kind];
        const robbed = latest === robbedAt;
        const say = robbed ? TARGETS[item.kind].food!.says : thing.cone ? 'Not the flake!' : r.say;
        const w = robbed ? Math.max(r.w, say.length * 22) : r.w;
        const size = robbed ? 46 : r.size;
        // a robbed person has Geoff right over them, so they shout past his beak
        const [dx, dy] = robbed ? [420, -230] : r.at;
        const [tipX, tipY] = robbed ? [60, -150] : r.tip;
        // kept on the screen as its speaker slides off to the left
        const at = Math.max(w / 2 + 30, X(x) + dx);
        bubbles.push(() => bubble(c, at, ground + dy, w, 70, X(x) + tipX, ground + tipY, say, size));
      }
    }
  }

  for (const e of g.effects) {
    const x = X(g.screenX(e.world));
    const age = g.time - e.born;
    // people wear their own; a miss from higher up leaves a wider mess
    if (e.kind === 'splat' && !e.on) {
      // spread across the zone that it missed with
      const half = X(e.half ?? RULES.zoneLow);
      const count = Math.max(1, Math.round(half / 50));
      for (let i = 0; i < count; i++)
        drawSplat(c, x + (count === 1 ? 0 : (i / (count - 1)) * 2 - 1) * Math.max(0, half - 40), Y(e.y) + (i % 2) * 10);
    }
  }

  // a reminder of what to do: mid-screen, to the right of Geoff, while the game slows
  if (g.hint && g.state === 'flying' && g.time - g.hint.at < RULES.hintFor) {
    const size = 60 + 36 * Math.min(1, (g.time - g.hint.at) * 8);
    const lines = g.hint.text.split(/ (?=on NOW|to swoop|for the)/);
    lines.forEach((line, i) => words(c, line, W * 0.62, 370 + i * 100, size, YELLOW));
  }

  // the count, or the shout, over the zone
  if (aim && g.tank > 0 && (aim.inside.length || next)) {
    const now = aim.inside.length > 0;
    const say = now ? 'NOW!' : String(Math.ceil(next!.eta / (RULES.warn / 3)));
    // above the heads, so that the zone itself is never hidden
    words(c, say, X(aim.x), ground - 265, now ? 80 : 60, now ? '#ff5a46' : YELLOW);
  }
  for (const drop of g.drops) {
    // one, three or five blobs, fanning out as they fall
    const size = tier(drop.from);
    const fan = Math.min(1, (drop.from - drop.y) / Math.max(0.01, drop.from - 0.2));
    const blobs = size * 2 - 1;
    for (let i = 0; i < blobs; i++) {
      const side = blobs === 1 ? 0 : (i / (blobs - 1)) * 2 - 1;
      drawPoo(c, X(FLIGHT.x + side * fan * zoneHalf(drop.from)), Y(drop.y + (i % 2) * 0.035));
    }
  }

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
  });

  if (g.loot && g.time - g.loot.at < 1.2) {
    // in his beak
    c.save();
    c.translate(X(FLIGHT.x) + 88, Y(drawnY) - 8);
    c.scale(0.7, 0.7);
    if (g.loot.kind === 'muncher') drawChips(c, 0, 0);
    else if (g.loot.kind === 'sausage') drawSausage(c);
    else {
      shape(c, 'M-12-6L14-6L1 40Z', '#d99a4e', 5);
      shape(c, oval(1, -18, 18), '#f5b8c4', 5);
    }
    c.restore();
  }

  for (const draw of bubbles) draw();

  for (const e of g.effects) {
    const age = g.time - e.born;
    if (e.kind === 'shout') {
      // the bonuses stand clear of the bubbles
      const big = /Double|at once/.test(e.text!);
      if (e.text === 'BRAWKK!') {
        words(c, e.text, X(FLIGHT.x), Y(Math.min(0.83, e.y)) - 40 - age * 30, 76, YELLOW);
        continue;
      }
      words(c, e.text!, X(FLIGHT.x + 0.05) + (big ? 250 : 40), Y(e.y) - age * 50, big ? 60 : 46, big ? YELLOW : undefined);
    }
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

