import { Flight, STEP } from './game/flight';
import { Detector } from './gestures/detector';
import { count, judge, type Count } from './gestures/replay';
import { signals } from './gestures/signals';
import type { InputEvent } from './input';
import { drawFlight } from './render/flight';
import { setupMeters, updatePanel } from './render/panel';
import { drawPreview } from './render/preview';
import { download, Recorder, TAKES, type Who } from './tracking/recorder';
import { Tracker } from './tracking/tracker';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const video = $<HTMLVideoElement>('video');
const canvas = $<HTMLCanvasElement>('preview');

let take = 0;
let who: Who = 'adult';

const flightCanvas = $<HTMLCanvasElement>('flight');

let flight = new Flight();
let detector = new Detector(16 / 9);
let aspect = 16 / 9;
let totals: Count = { flaps: 0, poos: 0 };
// A second detector that starts fresh with each take, exactly as a replay of the file would.
let takeDetector: Detector | null = null;
let takeCount: Count = { flaps: 0, poos: 0 };

const recorder = new Recorder((text, filename) => {
  const passed = judge(TAKES[take], takeCount);
  $('result').textContent = `Last take: ${takeCount.flaps} flaps, ${takeCount.poos} poos ${passed ? '✓' : '✗'}`;
  $('result').className = passed ? 'good' : 'bad';
  download(text, filename);
});

/** Keyboard and body both come through here. */
function send(e: InputEvent) {
  flight.apply(e);
  count([e], totals);
}

const tracker = new Tracker(video, (frame) => {
  const now = tracker.size.width / tracker.size.height;
  if (now !== aspect) detector = new Detector((aspect = now));
  detector.push(frame).forEach(send);
  if (recorder.state === 'recording') {
    takeDetector ??= new Detector(aspect);
    count(takeDetector.push(frame), takeCount);
  }
  recorder.frame(frame);
  drawPreview(canvas, video, frame.landmarks);
});

function showStart(show: boolean) {
  $('start').hidden = !show;
  $('live').hidden = show;
}

function startCamera() {
  flight = new Flight();
  detector = new Detector(aspect);
  totals = { flaps: 0, poos: 0 };
  showStart(false);
  void tracker.start();
}

function back() {
  recorder.stop();
  tracker.stop();
  canvas.getContext('2d')!.clearRect(0, 0, canvas.width, canvas.height);
  showStart(true);
}

function toggleRecording() {
  if (recorder.state !== 'idle') return recorder.stop();
  if (tracker.state !== 'on') return;
  takeDetector = null;
  takeCount = { flaps: 0, poos: 0 };
  recorder.arm({ take: TAKES[take], who, model: tracker.model!, ...tracker.size }, performance.now());
}

addEventListener('keyup', (e) => {
  if (e.code === 'ArrowDown') send({ type: 'sink', on: false });
});

addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  const digit = Number(e.key);
  if (digit >= 1 && digit <= TAKES.length && recorder.state === 'idle') take = digit - 1;
  switch (e.code) {
    case 'ArrowUp':
      send({ type: 'flap', strength: 1 });
      break;
    case 'ArrowDown':
      send({ type: 'sink', on: true });
      break;
    case 'Space':
      send({ type: 'poo' });
      break;
    case 'KeyV':
      $('view').classList.toggle('camera-big');
      break;
    case 'Enter':
      if (!$('start').hidden || tracker.state === 'error') startCamera();
      break;
    case 'Escape':
      back();
      break;
    case 'KeyF':
      if (document.fullscreenElement) void document.exitFullscreen();
      else void document.documentElement.requestFullscreen();
      break;
    case 'KeyD':
      $('panel').hidden = !$('panel').hidden;
      break;
    case 'KeyQ':
      void tracker.cycleModel();
      break;
    case 'KeyA':
      if (recorder.state === 'idle') void tracker.toggleAspect();
      break;
    case 'KeyC':
      if (recorder.state === 'idle') who = who === 'adult' ? 'child' : 'adult';
      break;
    case 'KeyR':
      toggleRecording();
      break;
  }
});

let last = performance.now();
let owed = 0;

function frame(now: number) {
  // fixed steps; a long stall (hidden tab) is not caught up
  owed = Math.min(0.25, owed + (now - last) / 1000);
  last = now;
  recorder.tick(now);
  if (!$('live').hidden) {
    for (; owed >= STEP; owed -= STEP) flight.step();
    drawFlight(flightCanvas, flight);
    $('totals').textContent = `${totals.flaps} flaps · ${totals.poos} poos · ${flight.sinking ? 'sinking' : 'gliding'}`;
    updatePanel(tracker, signals(tracker.last?.landmarks ?? null, tracker.size.width / tracker.size.height));

    $('take').textContent = `${take + 1}. ${TAKES[take].label} · ${who}`;
    const left = Math.ceil(recorder.remaining(now));
    $('rec').hidden = recorder.state === 'idle';
    $('rec').classList.toggle('on', recorder.state === 'recording');
    $('rec-count').textContent = String(left);
    $('rec-title').textContent =
      recorder.state === 'countdown'
        ? `Get ready: ${TAKES[take].label}`
        : `● ${TAKES[take].label} · ${takeCount.flaps} flaps, ${takeCount.poos} poos`;
  } else owed = 0;
  requestAnimationFrame(frame);
}

setupMeters();
showStart(true);
requestAnimationFrame(frame);
