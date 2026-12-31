import { describe, expect, it } from 'vitest';
import { STEP } from '../src/game/flight';
import { framing } from '../src/gestures/framing';
import { LOST, Session } from '../src/session';
import type { PoseFrame } from '../src/tracking/landmarks';
import { FPS, move, pose, type Pose } from './synth';

const A = 16 / 9;

/** Plays camera frames into a session in step with its clock. */
function player() {
  const s = new Session();
  let t = 0;
  const show = (seconds: number, at: ((s: number) => Partial<Pose>) | null, shift = 0) => {
    const frames: PoseFrame[] = at
      ? move(seconds, at, t)
      : Array.from({ length: Math.round(seconds * FPS) }, (_, i) => ({ t: t + (i * 1000) / FPS, landmarks: null }));
    for (const f of frames) {
      f.landmarks?.forEach((p) => (p[0] += shift));
      s.frame(f, A);
      s.step(STEP);
      s.step(STEP);
    }
    t += seconds * 1000;
  };
  return { s, show };
}

const flaps = (amp: number) => (s: number) => ({ wrist: -0.1 + amp * Math.cos(2 * Math.PI * 1.2 * s) });
const lift = (size: number) => (s: number) => ({ footL: s > 0.3 && s < 0.9 ? size : 0 });

function airborne() {
  const p = player();
  p.show(1.5, () => ({}));
  p.show(4, flaps(0.6));
  p.show(3, lift(0.4));
  p.s.skip(); // high
  p.s.skip(); // swoop
  p.show(2, () => ({}));
  return p;
}

describe('pre-flight check', () => {
  it('goes stand, flap, low poo, high poo, swoop, off', () => {
    const { s, show } = player();
    show(1.5, () => ({}));
    expect(s.phase).toBe('flap');
    show(4, flaps(0.6));
    expect(s.phase).toBe('leg');
    show(3, lift(0.4));
    expect(s.phase).toBe('high');
    show(4, flaps(0.6));
    show(3, lift(0.4));
    expect(s.phase).toBe('swoop');
    show(5, () => ({ wrist: -1 }));
    show(2, () => ({}));
    expect(s.phase).toBe('flying');
    expect(s.game.tank).toBe(5); // the practice poo is free
  });

  it('fits the thresholds to the player, within limits', () => {
    const { tune } = airborne().s;
    expect(tune.flapDrop).toBe(0.45);
    expect(tune.ankleLift).toBeCloseTo(0.24);
    const small = player();
    small.show(1.5, () => ({}));
    small.show(4, flaps(0.3));
    small.show(3, lift(0.22));
    expect(small.s.tune.flapDrop).toBeCloseTo(0.3, 1);
    expect(small.s.tune.ankleLift).toBe(0.18);
  });

  it('keeps the plan\'s thresholds for steps that are skipped', () => {
    const s = new Session();
    for (let i = 0; i < 6; i++) s.skip();
    expect(s.phase).toBe('flying');
    expect(s.tune).toEqual({ flapDrop: 0.4, ankleLift: 0.25 });
  });

  it('asks for more height until the big poo has been done', () => {
    const s = new Session();
    for (let i = 0; i < 3; i++) s.skip();
    const run = (seconds: number) => { for (let i = 0; i < seconds / STEP; i++) s.step(STEP); };
    s.input({ type: 'poo' });
    run(2);
    expect(s.phase).toBe('high');
    expect(s.tooLow).not.toBeNull();
    for (let i = 0; i < 4; i++) s.input({ type: 'flap', strength: 1 });
    run(1);
    s.input({ type: 'poo' });
    run(2.5);
    expect(s.phase).toBe('swoop');
    s.input({ type: 'sink', on: true });
    run(3);
    expect(s.phase).toBe('go');
  });

  it('says what to change', () => {
    const say = (change: (lm: ReturnType<typeof pose>) => void) => {
      const lm = pose({});
      change(lm);
      return framing(lm, A).say;
    };
    expect(framing(null, A).say).toBe('Stand on the X');
    expect(say((lm) => (lm[27][3] = 0))).toBe('Step back');
    expect(say((lm) => lm.forEach((p) => (p[0] += 0.2)))).toBe('Move right');
    expect(framing(pose({ wrist: -1 }), A).say).toBe('Arms out wide');
    expect(framing(pose({}), A).ok).toBe(true);
  });
});

describe('losing the player', () => {
  it('flies level, then pauses, then carries on', () => {
    const { s, show } = airborne();
    show(1, null);
    const y = s.game.flight.y;
    const time = s.game.time;
    show(0.5, null);
    expect(s.paused).toBe(false);
    expect(s.game.flight.y).toBeCloseTo(y);
    expect(s.game.time).toBeGreaterThan(time);

    show(LOST.pause, null);
    expect(s.paused).toBe(true);
    const frozen = s.game.time;
    show(1, null);
    expect(s.game.time).toBe(frozen);

    show(1, () => ({}));
    expect(s.paused).toBe(false);
    expect(s.game.time).toBeGreaterThan(frozen);
  });

  it('ignores somebody else who appears across the room', () => {
    const { s, show } = airborne();
    show(2.5, () => ({}), 0.3);
    expect(s.paused).toBe(true);
  });

  it('never pauses a keyboard player', () => {
    const s = new Session();
    for (let i = 0; i < 6; i++) s.skip();
    for (let i = 0; i < 600; i++) s.step(STEP);
    expect(s.paused).toBe(false);
  });
});
