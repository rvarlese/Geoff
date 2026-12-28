import { signals } from './gestures/signals';
import { setupMeters, updatePanel } from './render/panel';
import { drawPreview } from './render/preview';
import { download, Recorder, TAKES, type Who } from './tracking/recorder';
import { Tracker } from './tracking/tracker';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const video = $<HTMLVideoElement>('video');
const canvas = $<HTMLCanvasElement>('preview');

let take = 0;
let who: Who = 'adult';

const recorder = new Recorder(download);
const tracker = new Tracker(video, (frame) => {
  recorder.frame(frame);
  drawPreview(canvas, video, frame.landmarks);
});

function showStart(show: boolean) {
  $('start').hidden = !show;
  $('live').hidden = show;
}

function startCamera() {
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
  recorder.arm({ take: TAKES[take], who, model: tracker.model!, ...tracker.size }, performance.now());
}

addEventListener('keydown', (e) => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  const digit = Number(e.key);
  if (digit >= 1 && digit <= TAKES.length && recorder.state === 'idle') take = digit - 1;
  switch (e.code) {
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

function frame(now: number) {
  recorder.tick(now);
  if (!$('live').hidden) {
    updatePanel(tracker, signals(tracker.last?.landmarks ?? null, tracker.size.width / tracker.size.height));

    $('take').textContent = `${take + 1}. ${TAKES[take].label} · ${who}`;
    const left = Math.ceil(recorder.remaining(now));
    $('rec').hidden = recorder.state === 'idle';
    $('rec').classList.toggle('on', recorder.state === 'recording');
    $('rec-count').textContent = String(left);
    $('rec-title').textContent =
      recorder.state === 'countdown' ? `Get ready: ${TAKES[take].label}` : `● ${TAKES[take].label}`;
  }
  requestAnimationFrame(frame);
}

setupMeters();
showStart(true);
requestAnimationFrame(frame);
