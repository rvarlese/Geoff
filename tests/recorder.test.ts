import { describe, expect, it, vi } from 'vitest';
import { COUNTDOWN_MS, parseRecording, Recorder, TAKES } from '../src/tracking/recorder';
import type { Landmark } from '../src/tracking/landmarks';

const meta = { take: TAKES[4], who: 'child' as const, width: 1280, height: 720, model: 'full' };
const landmarks: Landmark[] = [[0.123456, 0.5, -0.1, 0.99]];

describe('Recorder', () => {
  it('records after the countdown, stops itself and replays what it saved', () => {
    const save = vi.fn();
    const r = new Recorder(save);
    r.arm(meta, 1000);
    r.frame({ t: 1100, landmarks }); // still counting down
    r.tick(1000 + COUNTDOWN_MS);
    r.frame({ t: 6033, landmarks });
    r.frame({ t: 6066, landmarks: null });
    r.tick(1000 + COUNTDOWN_MS + TAKES[4].seconds * 1000);

    expect(r.state).toBe('idle');
    const [text, filename] = save.mock.calls[0];
    expect(filename).toMatch(/^geoff-gliding-child-.*\.jsonl$/);
    const played = parseRecording(text);
    expect(played.meta.take.id).toBe('gliding');
    expect(played.frames).toEqual([
      { t: 6033, landmarks: [[0.1235, 0.5, -0.1, 0.99]] },
      { t: 6066, landmarks: null },
    ]);
  });

  it('saves nothing when cancelled during the countdown', () => {
    const save = vi.fn();
    const r = new Recorder(save);
    r.arm(meta, 0);
    r.stop();
    expect(save).not.toHaveBeenCalled();
  });
});
