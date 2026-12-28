// Geoff: smug, well fed, never sorry. Drawn around the middle of his body at (0, 0).
import { INK, RED, YELLOW, flat, line, oval, shape, type Ctx } from './paint';

const SCALE = 0.6;
/** the wing is drawn raised by this much (radians); it turns about the shoulder */
const DRAWN_AT = 0.91;
const SHOULDER = [-10, -10];
const ORANGE = '#e8862b';

export interface Pose {
  /** wing elevation in radians: positive is up, 0 is level */
  wing: number;
  /** 0..5: the belly gets rounder as the tank fills */
  tank: number;
  /** a leg cocked, just after a poo */
  cocked?: boolean;
  tilt?: number;
  faded?: boolean;
}

function wing(c: Ctx, angle: number, draw: () => void) {
  c.save();
  c.translate(SHOULDER[0], SHOULDER[1]);
  // turning a leftward wing clockwise raises its tip
  c.rotate(angle - DRAWN_AT);
  c.translate(-SHOULDER[0], -SHOULDER[1]);
  draw();
  c.restore();
}

export function drawGeoff(c: Ctx, x: number, y: number, pose: Pose) {
  const bottom = 48 + pose.tank * 9;
  const drop = bottom - 86; // how far the feet move with the belly
  c.save();
  c.translate(x, y);
  c.rotate(pose.tilt ?? 0);
  c.scale(SCALE, SCALE);
  if (pose.faded) c.globalAlpha = 0.45;

  // far wing
  wing(c, pose.wing * 0.9 + 0.25, () =>
    shape(c, 'M-26-42Q-78-150-172-170Q-154-146-166-134Q-142-128-150-108Q-120-104-122-86Q-92-70-70-30Z', '#8494ab', 8),
  );
  // tail
  shape(c, 'M-104-6L-182-34L-166-8L-190 12L-106 40Z', '#fff', 8);
  line(c, 'M-180-32l26 12M-186 12l28 2', 7);

  // one leg down, one cocked when there is business to do
  c.save();
  c.translate(0, drop);
  line(c, 'M-6 68L-20 104', 11, ORANGE);
  shape(c, 'M-24 98L-62 116L-40 118L-44 132L-22 120L-10 132L-10 100Z', ORANGE, 6, 2);
  if (!pose.cocked) {
    line(c, 'M40 66L44 100', 11, ORANGE);
    shape(c, 'M42 96L8 112L28 114L24 128L44 116L56 128L56 96Z', ORANGE, 6, 2);
  }
  c.restore();

  // body and head in one
  shape(
    c,
    `M-124 6C-112-46-42-62 10-58C30-64 40-84 44-104C52-146 130-152 146-106C158-76 148-52 140-34C158 22 106 ${bottom} 20 ${bottom}C-60 ${bottom + 2}-116 ${bottom - 34}-124 6Z`,
    '#fff',
    10,
  );
  flat(c, `M-104 ${bottom - 56}C-60 ${bottom - 12} 60 ${bottom - 4} 132 ${bottom - 52}C110 ${bottom - 2}-50 ${bottom + 14}-104 ${bottom - 56}Z`, '#dfe4ea');

  if (pose.cocked) {
    c.save();
    c.translate(0, drop);
    line(c, 'M30 66Q78 58 96 92', 13, ORANGE);
    shape(c, 'M90 88L142 72L130 92L150 98L132 108L140 126L94 104Z', ORANGE, 6, 2);
    c.restore();
  }

  // face: half-lidded and pleased with himself
  shape(c, oval(108, -104, 17, 15), '#fff', 5, 0);
  flat(c, oval(114, -100, 7), INK);
  shape(c, 'M89-108Q108-124 128-108Q108-102 89-108Z', '#dfe4ea', 5, 0);
  line(c, 'M84-128Q108-142 132-124', 7);
  shape(c, 'M138-96Q176-102 208-78Q214-66 204-54Q200-68 188-68Q162-62 138-64Z', YELLOW, 6);
  shape(c, oval(188, -76, 6), RED, 2, 1);
  line(c, 'M138-78Q166-78 190-72', 4);
  line(c, 'M134-70q4 12 16 12', 4);

  // near wing
  wing(c, pose.wing, () => {
    shape(c, 'M-10-20Q-20-116-118-150Q-104-124-124-116Q-100-100-118-84Q-92-76-100-58Q-72-50-72-30Q-30 30 34 6Q30-20-10-20Z', '#aab8cc', 9);
    shape(c, 'M-118-150Q-104-124-124-116Q-104-106-90-108Q-86-134-118-150Z', INK, 4, 0);
    line(c, 'M-72-84Q-40-60-30-30M-52-100Q-18-70-10-34', 4);
  });
  c.restore();
}
