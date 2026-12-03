// Boot and the one loop: input is read as it happens, the engine's melting timer
// advances every animation frame, and the renderer paints what is there. The game
// moves between four screens: title, play, relic draft and game over.
//
// ?seed=N fixes the dealt words. ?shot=start|play|boss|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_ENDLESS_KEY, BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_RELIC, SCREEN_TITLE, createEngine } from './engine.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const root = document.getElementById('app');
const status = document.getElementById('status');
const engine = createEngine(createRandom(seed), 'story');
const renderer = createRenderer(root);
const view = { best: readBest(BEST_KEY), bestEndless: readBest(BEST_ENDLESS_KEY) };

function readBest(key) {
  try {
    return Number.parseInt(window.localStorage.getItem(key) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(key, value) {
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function syncBest() {
  const s = engine.state;
  s.best = view.best;
  s.bestEndless = view.bestEndless;
  if (s.screen === SCREEN_OVER) {
    const key = s.mode === 'endless' ? BEST_ENDLESS_KEY : BEST_KEY;
    const current = s.mode === 'endless' ? view.bestEndless : view.best;
    if (s.score > current) {
      if (s.mode === 'endless') view.bestEndless = s.score;
      else view.best = s.score;
      saveBest(key, s.score);
      s.best = view.best;
      s.bestEndless = view.bestEndless;
    }
  }
}

function paint() {
  syncBest();
  renderer.show(engine.state.screen, engine.state);
  status.textContent = statusLine(engine.state);
}

function statusLine(s) {
  if (s.screen === SCREEN_TITLE) return 'Word Ladder. Solve a word and the next word grows one letter longer. Fail and it shrinks.';
  if (s.screen === SCREEN_OVER) return s.won ? `You conquered the ladder! Final score ${s.score}.` : `Game over. Final score ${s.score}.`;
  if (s.screen === SCREEN_RELIC) return 'Relic draft: pick one relic.';
  return `Rung ${s.rung}, ${s.target ? s.target.length : ''} letters, score ${s.score}, ${s.hearts} hearts, ${Math.ceil(s.timeLeft)} seconds left.`;
}

const hooks = {
  startMode(mode) {
    engine.state.mode = mode;
    engine.startGame();
    paint();
  },
  toMenu() {
    engine.state.screen = SCREEN_TITLE;
    paint();
  },
};

createInput(root, engine, renderer, { ...hooks, onScreenChange: paint });

function runShot(name) {
  const screen = stageShot(name, engine);
  // A staged scene is painted twice (fonts settle) and then flagged ready.
  let painted = 0;
  function paintShot() {
    syncBest();
    renderer.show(screen, engine.state);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paintShot);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paintShot);
}

function runGame() {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    engine.tick(dt);
    // Paint every frame, not only while playing: a solve can flip the screen to
    // the relic draft or game over between frames, and the loop must not miss it.
    paint();
    requestAnimationFrame(frame);
  }
  paint();
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
