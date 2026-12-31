import { describe, expect, it } from 'vitest';
import type { Item } from '../src/game/course';
import { Flight, STEP } from '../src/game/flight';
import { fallTime, Game, RULES, TARGETS, zoneHalf } from '../src/game/game';

const sausage: Item = { type: 'target', at: 5, kind: 'sausage' };
const hover = (g: Game, y: number, until: number) => {
  while (g.time < until) { g.flight.y = y; g.flight.vy = 0; g.step(); }
};

describe('stealing food', () => {
  it('takes it when Geoff passes low, once, and fills the tank by one', () => {
    const g = new Game([sausage]);
    g.tank = 2;
    hover(g, 0.22, 6);
    expect(g.steals).toBe(1);
    expect(g.tank).toBe(3);
    expect(g.score).toBe(RULES.snatchPoints);
    expect(g.noises.map((n) => n.name)).toContain('snatch');
  });

  it('is out of reach from higher up', () => {
    const g = new Game([sausage]);
    hover(g, 0.4, 6);
    expect(g.steals).toBe(0);
  });

  it('pays a bonus for pooing on him and then robbing him', () => {
    const g = new Game([sausage]);
    hover(g, 0.5, 5 - fallTime(0.5) - 0.1);
    g.apply({ type: 'poo' });
    // drop to snatch height before reaching him
    while (!g.steals || !g.hits) hover(g, 0.22, g.time + STEP);
    expect(g.hits).toBe(1);
    expect(g.steals).toBe(1);
    expect(g.effects.some((e) => e.text?.startsWith('Double trouble'))).toBe(true);
  });
});

describe('the countdown', () => {
  it('beeps three, two, one, then now, and a poo on "now" hits', () => {
    for (const kind of ['stroller', 'sausage', 'sunbather'] as const) {
      const g = new Game([{ type: 'target', at: 6, kind }]);
      while (!g.countdown()?.now) hover(g, 0.55, g.time + STEP);
      expect(g.noises.map((n) => n.count ?? n.name)).toEqual([3, 2, 1, 'now']);
      g.apply({ type: 'poo' });
      hover(g, 0.55, g.time + 2);
      expect(g.hits).toBe(1);
    }
  });

  it('gives most of a second from low down, and longer for the wider zone higher up', () => {
    const open = [0.3, 0.55, 0.8].map((y) => {
      const g = new Game([{ type: 'target', at: 6, kind: 'stroller' }]);
      let seconds = 0;
      while (g.time < 7) {
        hover(g, y, g.time + STEP);
        if (g.countdown()?.now) seconds += STEP;
      }
      return seconds;
    });
    expect(open[0]).toBeGreaterThan(0.6);
    expect(open[0]).toBeLessThan(0.85);
    expect(open[1]).toBeGreaterThan(open[0] + 0.15);
    expect(open[2]).toBeGreaterThan(open[1] + 0.15);
  });
});

describe('the splat zone', () => {
  it('hits exactly those whose bodies are touching it', () => {
    for (const [y, gap] of [[0.3, 0], [0.8, 0]]) {
      const half = zoneHalf(y) + TARGETS.stroller.half + gap;
      for (const [offset, hit] of [[half - 0.004, 1], [half + 0.004, 0]]) {
        const g = new Game([{ type: 'target', at: 6, kind: 'sausage' }]);
        // a man who stands still, this far from where the middle of the zone will land
        const lands = g.itemX.bind(g);
        g.itemX = () => 0.25 + offset;
        hover(g, y, 1);
        g.apply({ type: 'poo' });
        hover(g, y, 3);
        g.itemX = lands;
        expect(g.hits).toBe(hit);
      }
    }
  });
});

describe('swooping', () => {
  it('starts downwards at once, cutting short the hop from dropping the arms', () => {
    const f = new Flight();
    f.apply({ type: 'flap', strength: 1 });
    f.apply({ type: 'sink', on: true });
    expect(f.vy).toBeLessThan(0);
  });
});
