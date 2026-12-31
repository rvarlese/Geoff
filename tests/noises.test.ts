import { describe, expect, it } from 'vitest';
import { STEP } from '../src/game/flight';
import { Game } from '../src/game/game';

describe('what there is to hear', () => {
  it('names each thing as it happens', () => {
    const g = new Game([{ type: 'target', at: 2, kind: 'stroller' }]);
    g.apply({ type: 'flap', strength: 1 });
    while (g.time < 2 - 0.94) { g.flight.y = 0.75; g.flight.vy = 0; g.step(); }
    g.apply({ type: 'poo' });
    for (let i = 0; i < 2 / STEP; i++) g.step();
    expect(g.noises.map((n) => n.name).filter((n) => n !== 'tick' && n !== 'now')).toEqual(['flap', 'drop', 'splat', 'oi']);
  });

  it('has Geoff squawk now and then, and children giggle, then cry', () => {
    const g = new Game([{ type: 'target', at: 6, kind: 'kid' }]);
    while (g.time < 6.5) { g.flight.y = 0.22; g.flight.vy = 0; g.step(); }
    const names = g.noises.map((n) => n.name);
    expect(names.filter((n) => n === 'giggle')).toHaveLength(1);
    expect(names).toContain('cry');
    while (g.time < 30) g.step();
    expect(g.noises.filter((n) => n.name === 'brawk').length).toBeGreaterThanOrEqual(2);
  });
});
