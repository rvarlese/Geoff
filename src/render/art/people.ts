// The sunbather in the deckchair and the lady with the cornet. Drawn with their feet at (0, 0).
import { CREAM, INK, RED, ROSE, SKIN, YELLOW, flat, line, oval, shape, type Ctx } from './paint';

const WOOD = '#8a5a3c';
const MOUSTACHE = '#8a5a3c';
const SPLAT = 'M-44 0q6-18 24-9q2-22 20-9q16-18 22 4q28-5 22 11q16 8-8 11q-10 13-28 4q-16 11-30 0q-25 7-22-12Z';

function splat(c: Ctx, x: number, y: number, size = 1) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  shape(c, SPLAT, '#fff', 4, 1);
  c.restore();
}

/** a jolt that dies away: how far to leap, in art units */
const jolt = (hitFor: number | null, height: number) =>
  hitFor !== null && hitFor < 0.4 ? Math.sin((hitFor / 0.4) * Math.PI) * height : 0;

/** He is fast asleep until woken, then sits bolt upright and loses his newspaper. */
export function drawSunbather(c: Ctx, x: number, y: number, time: number, hitFor: number | null) {
  const awake = hitFor !== null;
  c.save();
  c.translate(x, y);
  c.scale(0.7, 0.7);

  // deckchair: back legs, striped canvas sling, then the front frame
  line(c, 'M22-92L112 2M-86 2L-6-64', 13, WOOD);
  shape(c, 'M42-206L104-190L30-48L-70-44L-64-72L-4-78Z', CREAM, 6);
  flat(c, 'M55-202L71-198L5-78L-10-78ZM84-196L98-192L30-58L16-49L4-50Z', '#2f7fa0');
  line(c, 'M42-206L104-190L30-48L-70-44L-64-72L-4-78Z', 6);
  line(c, 'M106-200L-30 4M36-214L112-194', 13, WOOD);

  c.translate(0, -jolt(hitFor, 46));
  const kick = awake ? Math.sin(time * 16) * 0.12 : 0;
  c.save();
  c.translate(-20, -70);
  c.rotate(kick);
  c.translate(20, 70);
  shape(c, 'M-26-84Q-70-106-96-78L-118-10L-96-6L-70-62Q-46-56-20-58Z', SKIN, 5);
  shape(c, 'M-122-14q-22 4-24 16h50l2-12Z', SKIN, 4);
  c.restore();

  // stripy bathing suit
  shape(c, 'M-4-132Q32-148 46-118Q56-76 22-58Q-18-50-32-72Q-34-112-4-132Z', CREAM, 6);
  line(c, 'M-20-112L42-124M-28-92L46-102M-26-72L36-80', 10, RED);
  shape(c, awake ? 'M-18-112Q-46-130-44-190L-24-192Q-26-142-4-120Z' : 'M-18-112Q-52-112-70-82L-54-72Q-38-92-14-90Z', SKIN, 5);

  shape(c, oval(28, -172, 32), SKIN, 6);
  shape(c, oval(18, -166, 10), ROSE, 3, 2);
  if (awake) {
    shape(c, oval(10, -184, 8, 10), '#fff', 3, 0);
    shape(c, oval(34, -186, 8, 10), '#fff', 3, 0);
    flat(c, oval(10, -183, 3.5), INK);
    flat(c, oval(33, -185, 3.5), INK);
    shape(c, oval(18, -146, 10, 8), '#6d1f26', 3, 0);
  } else line(c, 'M6-182q8 7 16 0M30-184q8 7 16 0', 4);
  shape(c, 'M0-152q14-12 24-2q12-8 24 4q-14 8-24 2q-12 6-24-4Z', MOUSTACHE, 3, 1);
  if (awake) {
    splat(c, 30, -206);
    // the newspaper takes off
    const t = Math.min(hitFor, 1.2);
    c.save();
    c.translate(70 + t * 60, -230 - t * 120 + t * t * 90);
    c.rotate(t * 7);
    shape(c, 'M-30-20L30-26L34 20L-26 26Z', CREAM, 4);
    line(c, 'M-18-8L20-12M-16 4L22 0M-14 14L14 11', 3);
    c.restore();
  } else {
    shape(c, 'M2-198Q16-224 48-210Q62-200 60-184Q36-204 2-198Z', CREAM, 5);
  }
  c.restore();
}

/** Lost in her cornet until it goes wrong: then the hat leaves and the eyes pop. */
export function drawIceCreamLady(c: Ctx, x: number, y: number, time: number, hitFor: number | null, cone: boolean, splatted = true, holds = true) {
  const shocked = hitFor !== null;
  const lick = shocked ? 0 : Math.max(0, Math.sin(time * 4));
  c.save();
  c.translate(x, y - jolt(hitFor, 26));
  c.scale(0.8, 0.8);
  c.rotate(shocked && hitFor < 1.5 ? Math.sin(time * 30) * 0.025 : 0);

  shape(c, 'M-36-16q34-4 42 12q2 8-6 8H-36ZM2-16q34-4 42 12q2 8-6 8H2Z', '#4a2c2c', 4, 2);
  line(c, 'M-20-16V-50M18-16V-50', 14, SKIN);
  shape(c, 'M-34-152Q0-166 34-152L62-46Q0-26-62-46Z', '#8d5a9e', 6);
  for (const [dx, dy] of [[-30, -80], [6, -108], [32, -66], [-6, -58], [-20, -126], [22, -136]]) flat(c, oval(dx, dy, 6), CREAM);
  shape(c, 'M-30-146Q-56-130-68-150L-80-138Q-62-106-28-118Z', SKIN, 5);
  shape(
    c,
    shocked ? 'M30-146Q70-150 78-200L60-206Q54-170 24-166Z' : 'M30-146Q58-128 50-100L34-104Q36-122 20-128Z',
    SKIN,
    5,
  );

  // the cornet, held where the bonus is scored, until Geoff has it
  if (holds) {
  shape(c, 'M-90-164L-62-164L-76-104Z', '#d99a4e', 5);
  line(c, 'M-86-152l20 14M-68-152l-14 18', 2);
  shape(c, 'M-96-166Q-100-190-80-192Q-82-214-66-208Q-48-192-58-180Q-50-164-64-164Z', '#f5b8c4', 5);
  line(c, 'M-66-206l12-24', 7, '#6b4030');
    if (shocked && cone) splat(c, -76, -194, 0.9);
  }

  shape(c, oval(-2, -198, 40), SKIN, 6);
  shape(c, oval(-8, -190, 11), ROSE, 3, 2);
  if (shocked) {
    shape(c, oval(-20, -208, 10, 12), '#fff', 4, 0);
    shape(c, oval(12, -208, 10, 12), '#fff', 4, 0);
    flat(c, oval(-22, -208, 4), INK);
    flat(c, oval(10, -208, 4), INK);
    line(c, 'M-32-228q10-10 22-3M2-231q14-8 24 4', 4);
    shape(c, oval(-6, -170, 9, 12), '#6d1f26', 4, 0);
  } else {
    line(c, 'M-28-208q8-8 16 0M6-208q8-8 16 0', 4);
    line(c, 'M-20-174q12 10 24 0', 4);
    if (lick > 0.5) shape(c, 'M-20-172q-16 0-20-8q10-8 22 2Z', ROSE, 3, 0);
  }

  // the hat
  const off = shocked ? Math.min(hitFor, 0.5) * 2 : 0;
  c.save();
  c.translate(off * 34, -off * 54 + (off ? Math.sin(time * 6) * 4 : 0));
  c.rotate(off * 0.35);
  shape(c, 'M-78-228Q-42-250-2-250Q42-250 76-226Q38-216-2-222Q-46-214-78-228Z', YELLOW, 6);
  shape(c, 'M-40-232Q-38-280 0-280Q38-280 36-234Q-2-222-40-232Z', YELLOW, 6);
  line(c, 'M-38-242Q-2-232 35-244', 11, RED);
  if (shocked && splatted && !cone) splat(c, 0, -274);
  c.restore();
  c.restore();
}
