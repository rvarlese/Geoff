// The tracking panel: numbers, warnings and the two movement meters.
import { THRESHOLDS, type Signals } from '../gestures/signals';
import { LM, seen } from '../tracking/landmarks';
import type { Tracker } from '../tracking/tracker';

const LOW_LUMA = 70;
const LOW_FPS = 25;

const $ = (id: string) => document.getElementById(id)!;
const pct = (n: number, min: number, max: number) => `${Math.min(100, Math.max(0, ((n - min) / (max - min)) * 100))}%`;

// wrist meter runs from 1.5 torso lengths below the shoulders to 1.5 above
const WRIST = [-1.5, 1.5] as const;
const LEG = [0, 0.6] as const;

export function setupMeters() {
  const band = $('wrist-band');
  band.style.left = pct(-THRESHOLDS.glideBand, ...WRIST);
  band.style.right = `calc(100% - ${pct(THRESHOLDS.glideBand, ...WRIST)})`;
}

export function updatePanel(tracker: Tracker, s: Signals) {
  const lm = tracker.last?.landmarks ?? null;
  const on = tracker.state === 'on';

  $('state').textContent =
    tracker.state === 'error' ? tracker.error : tracker.state === 'loading' ? 'Loading camera and model…' : '';
  $('fps').textContent = on && tracker.fps ? `${tracker.fps.toFixed(0)} fps` : '– fps';
  $('fps').className = !on || !tracker.fps ? '' : tracker.fps >= LOW_FPS ? 'good' : 'bad';
  $('model').textContent = tracker.model
    ? `${tracker.model} (${tracker.delegate})${tracker.loadingModel ? ` → ${tracker.loadingModel}…` : ''}`
    : '–';
  $('camera').textContent = on ? `${tracker.camera} · ${tracker.size.width}×${tracker.size.height} (asked for ${tracker.aspect})` : '–';

  for (const [id, index] of [['foot-l', LM.ankleL], ['foot-r', LM.ankleR]] as const) {
    const ok = !!lm && seen(lm[index]);
    $(id).className = ok ? 'good' : 'bad';
    $(id).textContent = `${id === 'foot-l' ? 'Left' : 'Right'} foot ${ok ? '✓' : '✗'}`;
  }

  const warnings: string[] = [];
  if (on) {
    if (!lm) warnings.push('Nobody found. Step back so your whole body fits.');
    if (tracker.luma !== null && tracker.luma < LOW_LUMA) warnings.push('Low light. Put a lamp on the player.');
    if (tracker.fps && tracker.fps < LOW_FPS) warnings.push('Low frame rate. Try more light, or Q for the Lite model.');
  }
  $('warnings').textContent = warnings.join(' ');

  $('wrist-value').textContent = s.wristHeight === null ? '–' : s.wristHeight.toFixed(2);
  $('wrist-mark').style.left = pct(s.wristHeight ?? WRIST[0], ...WRIST);
  $('wrist-mark').hidden = s.wristHeight === null;

  const trigger = s.legSource === 'knees' ? THRESHOLDS.kneeLift : THRESHOLDS.ankleLift;
  $('leg-source').textContent = s.legSource === 'knees' ? 'knees (ankle hidden)' : 'ankles';
  $('leg-value').textContent = s.legLift === null ? '–' : s.legLift.toFixed(2);
  $('leg-fill').style.width = pct(s.legLift ?? 0, ...LEG);
  $('leg-fill').classList.toggle('over', s.legLift !== null && s.legLift >= trigger);
  $('leg-trigger').style.left = pct(trigger, ...LEG);
  $('leg-rearm').style.left = pct(THRESHOLDS.ankleRearm, ...LEG);
  $('leg-rearm').hidden = s.legSource === 'knees';
}
