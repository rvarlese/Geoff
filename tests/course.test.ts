import { describe, expect, it } from 'vitest';
import { COURSE, DURATION } from '../src/game/course';

const at = (type: string) => COURSE.filter((i) => i.type === type).map((i) => i.at);

describe('the course keeps the plan\'s rules', () => {
  it('has chips by 9 seconds, then at least every 8 seconds', () => {
    const chips = at('chips');
    expect(chips[0]).toBeLessThanOrEqual(9); // the tank starts full
    [...chips.slice(1), DURATION].forEach((t, i) => expect(t - chips[i]).toBeLessThanOrEqual(8.001));
  });

  it('brings in the family, the pram and the old lady', () => {
    const kinds = COURSE.flatMap((i) => (i.type === 'target' ? [i.kind] : []));
    for (const kind of ['dad', 'mum', 'kid', 'pram', 'granny']) expect(kinds).toContain(kind);
  });
});
