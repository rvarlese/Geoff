import { describe, expect, it } from 'vitest';
import type { Item } from '../src/game/course';
import { STEP } from '../src/game/flight';
import { distanceAt, fallTime, Game, RULES } from '../src/game/game';

const run = (g: Game, seconds: number) => { for (let i = 0; i < seconds / STEP; i++) g.step(); };
/** hold Geoff still at a height */
const hover = (g: Game, y: number, until: number) => {
  while (g.time < until) { g.flight.y = y; g.flight.vy = 0; g.step(); }
};
const sunbather: Item = { type: 'target', at: 5, kind: 'sunbather' };

/** Poo so that it lands as the thing due at `at` passes under Geoff. */
function bomb(g: Game, at: number, y: number) {
  hover(g, y, at - fallTime(y));
  g.apply({ type: 'poo' });
  run(g, 1.5);
}

describe('Game', () => {
  it('scores by height', () => {
    for (const [y, points] of [[0.3, 50], [0.55, 100], [0.8, 150]]) {
      const g = new Game([sunbather]);
      bomb(g, 5, y);
      expect(g.score).toBe(points);
    }
  });

  it('adds 10% for each hit in a row, and a miss resets it', () => {
    const g = new Game([sunbather, { ...sunbather, at: 8 }, { ...sunbather, at: 14 }]);
    bomb(g, 5, 0.3);
    bomb(g, 8, 0.3);
    expect(g.score).toBe(50 + 55);
    bomb(g, 11, 0.3);
    expect(g.streak).toBe(0);
    bomb(g, 14, 0.3);
    expect(g.score).toBe(50 + 55 + 50);
  });

  it('lands where the marker was when the leg lifted, despite camera lag', () => {
    const g = new Game([]);
    g.lag = 0.15;
    hover(g, 0.6, 3);
    const marked = g.distance + g.aim().x - 0.25;
    hover(g, 0.6, 3.15);
    g.apply({ type: 'poo' });
    run(g, 1.5);
    const splat = g.effects.find((e) => e.kind === 'splat')!;
    expect(splat.world).toBeCloseTo(marked, 2);
    expect(distanceAt(3.15 + fallTime(0.6))).toBeCloseTo(splat.world, 2);
  });

  it('runs out after five, parps, and refills from chips', () => {
    const g = new Game([{ type: 'chips', at: 4 }]);
    for (let i = 0; i < 6; i++) g.apply({ type: 'poo' });
    expect(g.tank).toBe(0);
    expect(g.effects.some((e) => e.text === '*parp*')).toBe(true);
    hover(g, RULES.chipY, 4.5);
    expect(g.tank).toBe(2);
  });

  it('can eat every bag of chips, and ends on the chip shop', () => {
    const g = new Game();
    let nextFlap = 0;
    while (g.state !== 'done') {
      // low for chips, otherwise the middle
      const next = g.things.find((t) => t.item.type === 'chips' && !t.done && g.itemX(t.item) > 0.2);
      const want = next && g.itemX(next.item) < 0.55 ? 0.24 : 0.5;
      g.apply({ type: 'sink', on: g.flight.y > want + 0.08 });
      if (g.flight.y < want && g.time >= nextFlap) {
        g.apply({ type: 'flap', strength: 1 });
        nextFlap = g.time + 0.35;
      }
      g.step();
    }
    expect(g.things.filter((t) => t.item.type === 'chips' && !t.done)).toEqual([]);
    expect(g.flight.y).toBeCloseTo(RULES.roof);
    expect(g.time).toBeLessThan(64);
  });

  it('catches one, two or three of a family depending on the height', () => {
    const family: Item[] = (['dad', 'kid', 'mum'] as const).map((kind, i) => ({ type: 'target', at: 6 + (i - 1) * 0.45, kind }));
    for (const [y, caught] of [[0.3, 1], [0.55, 2], [0.8, 3]]) {
      const g = new Game(family);
      // middle height reaches the child and one neighbour, so aim a touch early
      bomb(g, caught === 2 ? 5.75 : 6, y);
      expect(g.hits).toBe(caught);
      expect(g.streak).toBe(1);
    }
  });

  it('pays for each extra person in the same splat', () => {
    const g = new Game([sunbather, { ...sunbather }]);
    bomb(g, 5, 0.3);
    expect(g.score).toBe(50 + 50 + RULES.extraBonus);
  });
});
