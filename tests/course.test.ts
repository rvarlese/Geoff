import { describe, expect, it } from 'vitest';
import { COURSE, DURATION } from '../src/game/course';
import { FLIGHT } from '../src/game/flight';
import { TARGETS } from '../src/game/game';

const at = (type: string) => COURSE.filter((i) => i.type === type).map((i) => i.at);

describe('the course keeps the plan\'s rules', () => {
  it('has chips by 9 seconds, then at least every 8 seconds', () => {
    const chips = at('chips');
    expect(chips[0]).toBeLessThanOrEqual(9); // the tank starts full
    [...chips.slice(1), DURATION].forEach((t, i) => expect(t - chips[i]).toBeLessThanOrEqual(8.001));
  });

  it('never puts chips right beside a lamppost', () => {
    for (const c of at('chips')) for (const l of at('lamppost')) expect(Math.abs(c - l)).toBeGreaterThanOrEqual(1);
  });

  it('never demands a climb of more than 0.4 H', () => {
    for (const i of COURSE) if (i.type === 'lamppost') expect(i.top + 0.05 - FLIGHT.floor).toBeLessThanOrEqual(0.4);
  });

  it('leaves time to climb after swooping for anyone\'s food', () => {
    const food = COURSE.filter((i) => i.type === 'target' && TARGETS[i.kind].food).map((i) => i.at);
    for (const f of food) for (const l of at('lamppost')) expect(l > f ? l - f : 9).toBeGreaterThanOrEqual(2.5);
  });
});
