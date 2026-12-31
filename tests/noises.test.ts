import { describe, expect, it } from 'vitest';
import { STEP } from '../src/game/flight';
import { Game, RULES } from '../src/game/game';

describe('what there is to hear', () => {
  it('names each thing as it happens', () => {
    const g = new Game([{ type: 'target', at: 2, kind: 'stroller' }]);
    g.apply({ type: 'flap', strength: 1 });
    while (g.time < 2 - 0.94) { g.flight.y = 0.75; g.flight.vy = 0; g.step(); }
    g.apply({ type: 'poo' });
    for (let i = 0; i < 2 / STEP; i++) g.step();
    expect(g.noises.map((n) => n.name).filter((n) => n !== 'tick' && n !== 'now')).toEqual(['flap', 'drop', 'splat', 'oi']);
  });

  it('has children giggle, then cry', () => {
    const g = new Game([{ type: 'target', at: 6, kind: 'kid' }]);
    while (g.time < 6.5) { g.flight.y = 0.22; g.flight.vy = 0; g.step(); }
    const names = g.noises.map((n) => n.name);
    expect(names.filter((n) => n === 'giggle')).toHaveLength(1);
    expect(names).toContain('cry');
  });
});

describe('chips and reminders', () => {
  it('squawks when Geoff sees chips and when he eats them', () => {
    const g = new Game([{ type: 'chips', at: 6 }]);
    while (g.time < 8) { g.flight.y = RULES.chipY; g.flight.vy = 0; g.step(); }
    expect(g.noises.filter((n) => n.name === 'brawk')).toHaveLength(2);
  });

  it('reminds at the first sight, then only after misses', () => {
    const g = new Game([
      ...[4, 5, 12].map((at) => ({ type: 'target' as const, at, kind: 'sausage' as const })),
      { type: 'chips', at: 18 },
      { type: 'chips', at: 26 },
    ]);
    const said: string[] = [];
    let last = 0;
    while (g.time < 27) {
      g.flight.y = 0.7;
      g.flight.vy = 0;
      g.step();
      if (g.hint && g.hint.at !== last) {
        said.push(g.hint.text);
        last = g.hint.at;
      }
    }
    // the first person, another once two have gone by, the first chips, and again after missing them
    expect(said).toEqual(['Lift a leg on NOW!', 'Lift a leg on NOW!', 'Arms down to swoop for chips!', 'Arms down to swoop for chips!']);
  });

  it('slows down while a reminder is up, then picks up again', () => {
    const g = new Game([{ type: 'chips', at: 4 }]);
    while (!g.hint) g.step();
    expect(g.pace).toBeCloseTo(RULES.hintPace);
    for (let i = 0; i < 200; i++) g.step();
    expect(g.pace).toBe(1);
  });
});
