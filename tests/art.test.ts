import { describe, expect, it } from 'vitest';
import { wingAngle } from '../src/render/game';

describe('Geoff\'s wings', () => {
  it('go up when the arms go up and down when they go down', () => {
    expect(wingAngle(1)).toBeGreaterThan(0);
    expect(wingAngle(0)).toBe(0);
    expect(wingAngle(-1)).toBeLessThan(0);
  });
});
