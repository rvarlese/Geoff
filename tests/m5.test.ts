import { describe, expect, it } from 'vitest';
import { COURSE, type Item } from '../src/game/course';
import { STEP } from '../src/game/flight';
import { brollyIsDown, fallTime, Game } from '../src/game/game';
import { Session } from '../src/session';
import { addScore, loadScores, qualifies } from '../src/scores';

const hover = (g: Game, y: number, until: number) => {
  while (g.time < until) { g.flight.y = y; g.flight.vy = 0; g.step(); }
};
const brolly: Item = { type: 'target', at: 6, kind: 'umbrella' };

describe('the umbrella man', () => {
  it('can be hit on "now", once he has lowered it', () => {
    for (const y of [0.3, 0.55, 0.9]) {
      const g = new Game([brolly]);
      while (!g.countdown()?.now) hover(g, y, g.time + STEP);
      g.apply({ type: 'poo' });
      hover(g, y, g.time + 2);
      expect(g.score).toBeGreaterThanOrEqual(250);
    }
  });

  it('keeps a poo off with it while it is up', () => {
    const g = new Game([brolly]);
    hover(g, 0.5, 6 - fallTime(0.5));
    g.apply({ type: 'poo' });
    // pretend that he never lowers it
    g.things[0].item = { ...brolly, at: 60 };
    const itemX = g.itemX.bind(g);
    g.itemX = (_item, t) => itemX(brolly, t);
    hover(g, 0.5, 8);
    expect(g.score).toBe(0);
    expect(g.things[0].blockedAt).toBeDefined();
  });
});

describe('the Mayor', () => {
  it('appears once, near the end, and is worth 1000', () => {
    const mayors = COURSE.filter((i) => i.type === 'target' && i.kind === 'mayor');
    expect(mayors).toHaveLength(1);
    expect(mayors[0].at).toBeGreaterThan(50);
    const g = new Game([{ type: 'target', at: 6, kind: 'mayor' }]);
    hover(g, 0.3, 6 - fallTime(0.3));
    g.apply({ type: 'poo' });
    hover(g, 0.3, 8);
    expect(g.score).toBe(1000);
  });
});

describe('high scores', () => {
  it('keeps the best ten, highest first', () => {
    let list = loadScores({ getItem: () => null });
    for (let i = 1; i <= 12; i++) list = addScore(list, `p${i}`, i * 100);
    expect(list).toHaveLength(10);
    expect(list[0]).toEqual({ name: 'p12', score: 1200 });
    expect(qualifies(list, 300)).toBe(false);
    expect(qualifies(list, 350)).toBe(true);
    expect(qualifies([], 0)).toBe(false);
  });

  it('shrugs off a spoilt table', () => {
    expect(loadScores({ getItem: () => '{oops' })).toEqual([]);
    expect(loadScores({ getItem: () => '[{"name":3}]' })).toEqual([]);
  });
});

describe('the end of a run', () => {
  it('does not ask where Geoff has gone once it is over', () => {
    const s = new Session();
    for (let i = 0; i < 6; i++) s.skip();
    s.game.state = 'done';
    // as though the camera had been watching until now
    Object.assign(s, { body: true });
    for (let i = 0; i < 5 / STEP; i++) s.step();
    expect(s.paused).toBe(false);
  });
});
