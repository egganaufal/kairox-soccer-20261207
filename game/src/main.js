// Comet Cup entry point: wires the canvas, the input, the match and the
// renderer together, runs the fixed-step loop, and stages screenshot scenes
// when the page is opened with ?shot=kickoff|shot|goal|fulltime.
import { VIEW } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createMatch, stepMatch } from './match.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const audio = createAudio();
const input = createInput(canvas);
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed'));
const match = createMatch(audio, Number.isFinite(seedParam) ? seedParam : 20261207);

let lastTime = performance.now();
let elapsed = 0;

function resizeCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}

function announceScore() {
  if (!statusLine) return;
  statusLine.textContent = `Comet Cup: Crimson Comets ${match.score[0]}, Azure Arrows ${match.score[1]}, ${match.phase}.`;
}

if (shotName) {
  // Screenshot mode: stage the scene, draw one frame, and hold it still.
  resizeCanvas();
  const scene = stageShot(shotName, match);
  render(ctx, match, 0.6);
  announceScore();
  document.title = `Comet Cup — ${scene.caption}`;
  window.__cometCup = { match, scene: shotName };
} else {
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();
  window.addEventListener('keydown', (event) => {
    if (event.code === 'KeyM') {
      const muted = audio.toggleMute();
      match.muted = muted;
    }
  });

  function frame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    elapsed += dt;
    // Fixed 60 Hz steps keep the physics identical at any frame rate.
    let remaining = dt;
    while (remaining > 0) {
      const step = Math.min(remaining, 1 / 60);
      stepMatch(match, input, step);
      remaining -= step;
    }
    render(ctx, match, elapsed);
    announceScore();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
