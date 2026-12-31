// Made-up movement. It shows the logic behaves; only real recordings show the thresholds are right.
import { describe, expect, it } from 'vitest';
import { replay } from '../src/gestures/replay';
import { Detector } from '../src/gestures/detector';
import { FPS, move, type Pose } from './synth';

const A = 16 / 9;
const flapping = (from: number, to: number, hz = 1.2) => (s: number) => (from + to) / 2 + ((from - to) / 2) * Math.cos(2 * Math.PI * hz * s);
/** ten lifts, alternating sides, one every 1.2 s */
const lifts = (size: number) => (s: number): Partial<Pose> => {
  const up = s % 1.2 > 0.4 && s % 1.2 < 0.9 && s < 12 ? size : 0;
  return Math.floor(s / 1.2) % 2 ? { footL: up } : { footR: up };
};

describe('Detector', () => {
  it('counts 10 big flaps and 10 small ones', () => {
    expect(replay(move(10 / 1.2, (s) => ({ wrist: flapping(0.6, -0.8)(s) })), A).flaps).toBe(10);
    expect(replay(move(10 / 1.2, (s) => ({ wrist: flapping(0, -0.55)(s) })), A).flaps).toBe(10);
  });

  it('counts 10 low leg lifts with the arms still', () => {
    expect(replay(move(12, lifts(0.3)), A)).toEqual({ flaps: 0, poos: 10 });
  });

  it('counts leg lifts while flapping', () => {
    const got = replay(move(12, (s) => ({ ...lifts(0.3)(s), wrist: flapping(0.4, -0.7)(s) })), A);
    expect(got.poos).toBe(10);
    expect(got.flaps).toBeGreaterThanOrEqual(13);
  });

  it('gives one poo for a leg that is held up', () => {
    expect(replay(move(5, (s) => ({ footL: s > 1 ? 0.5 : 0 })), A).poos).toBe(1);
  });

  it('ignores gliding, jumping and a single bad frame', () => {
    expect(replay(move(10, (s) => ({ wrist: 0.1 * Math.sin(9 * s) })), A)).toEqual({ flaps: 0, poos: 0 });
    expect(replay(move(8, (s) => ({ footL: s % 1.6 < 0.4 ? 0.4 : 0, footR: s % 1.6 < 0.4 ? 0.4 : 0 })), A).poos).toBe(0);
    const spike = move(3, (s) => (Math.abs(s - 1) < 0.5 / FPS ? { wrist: 1, footL: 0.6 } : { wrist: -0.3 }));
    expect(replay(spike, A)).toEqual({ flaps: 0, poos: 0 });
  });

  it('sinks only when the arms stay down, and glides again when they lift or the body goes', () => {
    const d = new Detector(A);
    const run = (frames: ReturnType<typeof move>) => frames.flatMap((f) => d.push(f)).filter((e) => e.type === 'sink');
    expect(run(move(5, (s) => ({ wrist: flapping(0.4, -1.1)(s) })))).toEqual([]);
    expect(run(move(1, () => ({ wrist: -1.1 }), 5000))).toEqual([{ type: 'sink', on: true }]);
    expect(run(move(1, () => ({ wrist: 0 }), 6000))).toEqual([{ type: 'sink', on: false }]);
    run(move(1, () => ({ wrist: -1.1 }), 7000));
    const gone = Array.from({ length: 30 }, (_, i) => ({ t: 8000 + i * 33, landmarks: null }));
    expect(run(gone)).toEqual([{ type: 'sink', on: false }]);
  });
});

describe('a tired flapper', () => {
  it('can rest at the bottom of each flap without swooping', () => {
    const d = new Detector(16 / 9);
    const rest = (s: number) => {
      const p = s % 1.2;
      return { wrist: p < 0.4 ? 0.2 : p < 0.6 ? 0.2 - (p - 0.4) * 6 : p < 1 ? -1 : -1 + (p - 1) * 6 };
    };
    const events = move(6, rest).flatMap((f) => d.push(f));
    expect(events.filter((e) => e.type === 'sink')).toEqual([]);
    expect(events.filter((e) => e.type === 'flap').length).toBeGreaterThanOrEqual(4);
  });
});
