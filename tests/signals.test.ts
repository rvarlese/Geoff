import { describe, expect, it } from 'vitest';
import { signals, torsoLength } from '../src/gestures/signals';
import { LM, seen, type Landmark } from '../src/tracking/landmarks';

/** A standing body with a torso 0.25 image-heights long, arms out at shoulder height. */
function body(changes: Partial<Record<keyof typeof LM, Partial<{ x: number; y: number; vis: number }>>> = {}) {
  const lm: Landmark[] = Array.from({ length: 33 }, () => [0.5, 0.5, 0, 0]);
  const put = (name: keyof typeof LM, x: number, y: number) => {
    const c = changes[name] ?? {};
    lm[LM[name]] = [c.x ?? x, c.y ?? y, 0, c.vis ?? 1];
  };
  put('shoulderL', 0.55, 0.3);
  put('shoulderR', 0.45, 0.3);
  put('elbowL', 0.65, 0.3);
  put('elbowR', 0.35, 0.3);
  put('wristL', 0.72, 0.3);
  put('wristR', 0.28, 0.3);
  put('hipL', 0.53, 0.55);
  put('hipR', 0.47, 0.55);
  put('kneeL', 0.53, 0.7);
  put('kneeR', 0.47, 0.7);
  put('ankleL', 0.53, 0.85);
  put('ankleR', 0.47, 0.85);
  return lm;
}
const A = 16 / 9;

describe('signals', () => {
  it('measures the torso', () => {
    expect(torsoLength(body(), A)).toBeCloseTo(0.25);
  });

  it('reads wrists above the shoulders as positive (image y grows downwards)', () => {
    expect(signals(body({ wristL: { y: 0.2 }, wristR: { y: 0.2 } }), A).wristHeight).toBeCloseTo(0.4);
    expect(signals(body({ wristL: { y: 0.55 }, wristR: { y: 0.55 } }), A).wristHeight).toBeCloseTo(-1);
  });

  it('uses the elbow when a wrist is lost, and the other arm when an arm is lost', () => {
    expect(signals(body({ wristL: { vis: 0.1 }, elbowL: { y: 0.25 }, wristR: { y: 0.25 } }), A).wristHeight).toBeCloseTo(0.3);
    expect(signals(body({ wristL: { vis: 0 }, elbowL: { vis: 0 }, wristR: { y: 0.2 } }), A).wristHeight).toBeCloseTo(0.4);
  });

  it('sees a lifted leg from either ankle, but not a jump', () => {
    expect(signals(body({ ankleL: { y: 0.75 } }), A).legLift).toBeCloseTo(0.4);
    expect(signals(body({ ankleR: { y: 0.75 } }), A).legLift).toBeCloseTo(0.4);
    expect(signals(body({ ankleL: { y: 0.75 }, ankleR: { y: 0.75 } }), A).legLift).toBeCloseTo(0);
  });

  it('falls back to the knees when an ankle is hidden or out of the picture', () => {
    const s = signals(body({ ankleL: { y: 1.05 }, kneeL: { y: 0.65 } }), A);
    expect(s.legSource).toBe('knees');
    expect(s.legLift).toBeCloseTo(0.2);
  });

  it('says nothing without a body or a torso', () => {
    expect(signals(null, A).wristHeight).toBeNull();
    expect(signals(body({ hipL: { vis: 0.2 } }), A).legLift).toBeNull();
  });

  it('does not trust an off-screen point, however confident', () => {
    expect(seen([0.5, 1.2, 0, 0.9])).toBe(false);
  });
});
