// The high-score table, kept in the browser.
export interface Score {
  name: string;
  score: number;
}

const KEY = 'geoff.scores';
const KEEP = 10;

export function loadScores(store: Pick<Storage, 'getItem'>): Score[] {
  try {
    const list = JSON.parse(store.getItem(KEY) ?? '[]');
    return Array.isArray(list)
      ? list.filter((s): s is Score => typeof s?.name === 'string' && typeof s.score === 'number')
      : [];
  } catch {
    return [];
  }
}

export const saveScores = (store: Pick<Storage, 'setItem'>, scores: Score[]) => store.setItem(KEY, JSON.stringify(scores));

export const qualifies = (scores: Score[], score: number) =>
  score > 0 && (scores.length < KEEP || score > scores[scores.length - 1].score);

/** Highest first; of two equal scores the earlier one stays on top. */
export const addScore = (scores: Score[], name: string, score: number) =>
  [...scores, { name, score }].sort((a, b) => b.score - a.score).slice(0, KEEP);
