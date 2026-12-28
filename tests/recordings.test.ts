// Plays back anything in recordings/ (not in git) and judges it against milestone M1.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { judge, replay } from '../src/gestures/replay';
import { parseRecording, TAKES } from '../src/tracking/recorder';

const dir = new URL('../recordings/', import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith('.jsonl'));

describe.skipIf(!files.length)('real recordings', () => {
  it.each(files)('%s', (file) => {
    const { meta, frames } = parseRecording(readFileSync(new URL(file, dir), 'utf8'));
    const take = TAKES.find((t) => t.id === meta.take.id)!;
    const got = replay(frames, meta.width / meta.height);
    console.log(`${file}: ${got.flaps} flaps, ${got.poos} poos`);
    expect(judge(take, got), JSON.stringify(got)).toBe(true);
  });
});
