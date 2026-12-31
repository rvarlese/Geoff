import { describe, expect, it } from 'vitest';
import { Flight, STEP } from '../src/game/flight';

/** fly for some seconds, flapping every `every` seconds */
function fly(f: Flight, seconds: number, every: number) {
  const gap = Math.round(every / STEP);
  for (let i = 0; i < Math.round(seconds / STEP); i++) {
    if (i % gap === 0) f.apply({ type: 'flap', strength: 1 });
    f.step();
  }
}

describe('Flight', () => {
  it('stays up on one flap every 3.5 s', () => {
    const f = new Flight();
    fly(f, 14, 3.5);
    expect(f.y).toBeGreaterThan(0.55);
    expect(f.y).toBeLessThan(0.86);
  });

  it('climbs about 0.65 H in 2.3 s on two flaps a second', () => {
    const f = new Flight();
    f.y = 0.3;
    fly(f, 2.3, 0.5);
    expect(f.y - 0.3).toBeGreaterThan(0.6);
    expect(f.y - 0.3).toBeLessThan(0.7);
  });

  it('stays inside the flying range', () => {
    const f = new Flight();
    fly(f, 20, 0.3);
    expect(f.y).toBeLessThanOrEqual(0.95);
    f.apply({ type: 'sink', on: true });
    for (let i = 0; i < 600; i++) f.step();
    expect(f.y).toBeGreaterThanOrEqual(0.2);
  });

  it('takes about 0.9 s to land a poo from 0.7 H up', () => {
    const f = new Flight();
    f.y = 0.75;
    f.apply({ type: 'poo' });
    let t = 0;
    for (; !f.poos[0].landed; t += STEP) f.step();
    expect(t).toBeCloseTo(0.94, 1);
  });
});
