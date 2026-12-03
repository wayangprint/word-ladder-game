// The screenshot scenes behind ?shot=start|play|boss|end. Each one plays the real
// rules forward from a fresh engine for a fixed script, so the frame is what a short
// game really looks like and the same seed always gives the same frame.
import { SCREEN_OVER, SCREEN_PLAY } from './engine.js';

function solveWord(engine, word) {
  for (const ch of word) engine.typeLetter(ch);
  engine.submitGuess(word);
}

function wrongGuess(engine, word) {
  for (const ch of word) engine.typeLetter(ch);
  engine.submitGuess(word);
}

/** Stage one named scene; returns the screen the renderer should show. */
export function stageShot(name, engine) {
  const s = engine.state;
  if (name === 'start') {
    return 'title';
  }
  if (name === 'play') {
    engine.startGame();
    // Rung 1 (3 letters): one wrong guess for yellow/grey feedback, then solve it.
    const target = s.target;
    const wrong = target[0] + 'X' + target.slice(2);
    wrongGuess(engine, target[0] === 'X' ? 'Z' + wrong.slice(1) : wrong);
    // Rung 2 (4 letters): solve it outright to show the ladder growing + combo.
    solveWord(engine, s.target);
    // Solving rung 2 opens the relic draft: take the first relic and climb on.
    if (s.screen === 'relic' && s.relicOffer) engine.chooseRelic(s.relicOffer[0].id);
    // Rung 3 (5 letters): one partial guess, input half-typed, timer running.
    const t3 = s.target;
    const guess3 = t3[0] + t3[1] + 'Q' + t3.slice(3);
    wrongGuess(engine, guess3);
    engine.typeLetter(t3[0]);
    engine.typeLetter(t3[1]);
    return SCREEN_PLAY;
  }
  if (name === 'boss') {
    engine.startGame();
    // Climb fast: solve rungs 1-6, declining every relic draft, to reach the boss.
    let guard = 0;
    while (!s.boss && guard < 30) {
      guard += 1;
      if (s.screen === 'relic' && s.relicOffer) {
        engine.chooseRelic(s.relicOffer[0].id);
        continue;
      }
      if (s.screen === SCREEN_PLAY) solveWord(engine, s.target);
    }
    // Boss word: one wrong guess for feedback, then half-type the answer.
    const boss = s.target;
    const wrongBoss = boss.slice(0, 8) + (boss[8] === 'Z' ? 'Q' : 'Z');
    wrongGuess(engine, wrongBoss);
    for (const ch of boss.slice(0, 4)) engine.typeLetter(ch);
    return SCREEN_PLAY;
  }
  if (name === 'end') {
    engine.startGame();
    let guard = 0;
    while (!s.won && guard < 40) {
      guard += 1;
      if (s.screen === 'relic' && s.relicOffer) {
        engine.chooseRelic(s.relicOffer[0].id);
        continue;
      }
      if (s.screen === SCREEN_PLAY) solveWord(engine, s.target);
      if (s.screen === SCREEN_OVER) break;
    }
    return SCREEN_OVER;
  }
  return 'title';
}
