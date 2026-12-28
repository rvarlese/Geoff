// The man with the knotted hanky. Drawn with his feet at (0, 0).
import { CREAM, INK, RED, ROSE, SKIN, flat, line, oval, shape, type Ctx } from './paint';
import { drawChips } from './props';

const SCALE = 0.8;
const SHIRT = CREAM;
const TROUSERS = '#6f7f56';
const SHOE = '#4a2c2c';

export interface Look {
  /** he is wearing the evidence */
  splat?: boolean;
  /** food held up in front of him, until Geoff has it */
  holds?: 'chips' | 'sausage' | null;
  /** the sausage man: a jumper and a flat cap */
  cap?: boolean;
}

/** a sausage on a wooden fork, gripped at (0, 0) */
export function drawSausage(c: Ctx) {
  line(c, 'M0 14V-34', 7, '#c9975a');
  shape(c, 'M-30-44q-6-22 16-24q22 6 40-4q16-6 18 10q-2 16-24 20q-26 8-42 6q-8-2-8-8Z', '#a9522f', 5);
  line(c, 'M-14-56q18 4 34-6', 4, '#e3925f');
}

/**
 * @param time seconds, for the waddle and the fist
 * @param hitFor seconds since he was hit, or null while he is enjoying his stroll
 */
export function drawStroller(c: Ctx, x: number, y: number, time: number, hitFor: number | null, look: Look = { splat: true }) {
  const angry = hitFor !== null;
  const shirt = look.cap ? '#3f6f9a' : SHIRT;
  const step = Math.sin(time * (angry ? 14 : 7));
  // a hop of pure surprise, then stamping
  const hop = angry && hitFor < 0.35 ? Math.sin((hitFor / 0.35) * Math.PI) * 34 : 0;
  c.save();
  c.translate(x, y - hop);
  c.scale(SCALE, SCALE);

  const shoe = (at: number, flip: number, lift: number) =>
    shape(c, `M${at - 16 * flip} ${-16 - lift}q${34 * flip}-4 ${42 * flip} 12q${2 * flip} 8 ${-6 * flip} 8H${at - 16 * flip}Z`, SHOE, 4, 2);
  shoe(-30, -1, Math.max(0, step) * 10);
  shoe(26, 1, Math.max(0, -step) * 10);

  c.translate(0, -Math.abs(step) * 4);
  c.rotate(angry ? 0 : step * 0.03);
  shape(c, 'M-46-84L-42-14H-14L-4-70L8-14H38L42-84Z', TROUSERS, 5);
  shape(c, 'M-58-158Q-4-184 52-158Q66-116 46-76Q-2-60-50-76Q-70-116-58-158Z', shirt, 6);
  if (!look.cap) line(c, 'M-30-164L-24-74M28-164L22-74', 8, RED);

  if (angry) {
    // shaking fist
    c.save();
    c.translate(46, -150);
    c.rotate(Math.sin(time * 22) * 0.16);
    c.translate(-46, 150);
    shape(c, 'M46-152Q84-150 92-196L112-190Q108-126 52-122Z', shirt, 5);
    shape(c, oval(104, -208, 18), SKIN, 5);
    line(c, 'M94-216h20M96-206h20', 3);
    line(c, 'M126-232l16-12M132-208h20M112-240l4-18', 5);
    c.restore();
  } else {
    shape(c, 'M46-152Q78-130 76-88L58-86Q58-116 40-126Z', shirt, 5);
    shape(c, oval(68, -80, 14), SKIN, 5);
  }
  if (!look.holds) {
    shape(c, 'M-56-150Q-88-122-76-86L-58-90Q-62-116-40-124Z', shirt, 5);
    shape(c, oval(-68, -80, 14), SKIN, 5);
  }

  // head
  shape(c, oval(-4, -214, 48), SKIN, 6);
  shape(c, oval(-4, -204, 15), ROSE, 4, 2);
  if (angry) {
    line(c, 'M-36-240L-14-228M28-240L6-228', 7);
    shape(c, 'M-30-184Q-4-198 22-184Q12-160-4-160Q-22-160-30-184Z', '#6d1f26', 4);
    line(c, 'M-22-183Q-4-190 14-183', 5, CREAM);
  } else {
    line(c, 'M-32-236q12-8 22-1M2-237q11-7 22 1', 5);
    line(c, 'M-18-178q14 9 28 0', 4);
  }
  flat(c, oval(-20, -221, 5), INK);
  flat(c, oval(12, -221, 5), INK);
  shape(c, 'M-38-188q20-12 34-2q14-10 34 2q-18 8-34 2q-16 6-34-2Z', '#8a5a3c', 3, 1);

  if (look.cap) {
    shape(c, 'M-52-244Q-56-290-2-286Q48-284 46-244Q4-258-30-246Q-50-234-72-240Q-68-252-52-244Z', '#6b5a4a', 5);
  } else {
    // knotted hanky
    shape(c, 'M-50-240Q-44-276-4-276Q38-276 44-240Q-2-254-50-240Z', CREAM, 5);
    shape(c, oval(-52, -244, 9), CREAM, 4);
    shape(c, oval(46, -244, 9), CREAM, 4);
  }
  // ...and the evidence
  if (angry && look.splat) shape(c, 'M-30-276Q-22-300 4-290Q20-306 30-286Q50-282 36-268Q40-246 30-240Q22-244 24-262Q6-258-4-266Q-8-250-16-252Q-22-256-20-268Q-42-262-30-276Z', '#fff', 4, 1);

  // the food arm goes on last, in front of everything
  if (look.holds) {
    shape(c, 'M-50-152Q-70-120-96-140L-88-168Q-72-148-48-124Z', shirt, 5);
    c.save();
    c.translate(-94, -168);
    if (look.holds === 'chips') drawChips(c, 0, -14);
    else drawSausage(c);
    c.restore();
    shape(c, oval(-92, -154, 14), SKIN, 5);
  }
  c.restore();
}
