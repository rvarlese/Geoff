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
});
