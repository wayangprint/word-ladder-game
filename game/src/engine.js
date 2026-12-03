// The game itself: rungs, guesses, feedback, timer, hearts, relics, boss, both modes.
// Pure state + rules — no DOM here, so the staged screenshots play the real rules.
//
// The twist: solve a word and the next word grows ONE LETTER LONGER (climb the
// ladder); fail a word and the next word shrinks ONE LETTER SHORTER (slip down).
// Story: climb rungs 1-6 (3 to 8 letters), then the 9-letter BOSS round wins the game.
// Endless: keep climbing until the hearts run out; the score is the game.
import {
  BOSS, GUESSES_PER_WORD, HEARTS_MAX, HEARTS_START, RELIC_RUNGS, RUNGS_TO_BOSS,
  SCORE, lengthForRung, secondsForLength,
} from './config.js';
import { RELICS, WORDS_BY_LENGTH } from './words.js';
import { pickWord, shuffled } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_RELIC = 'relic';
export const SCREEN_OVER = 'over';

/** Wordle-style marks for a guess against the target, with duplicates handled fairly. */
export function markGuess(guess, target) {
  const marks = Array(guess.length).fill('grey');
  const left = {};
  for (let i = 0; i < target.length; i += 1) {
    if (guess[i] === target[i]) marks[i] = 'green';
    else left[target[i]] = (left[target[i]] ?? 0) + 1;
  }
  for (let i = 0; i < guess.length; i += 1) {
    if (marks[i] === 'green') continue;
    const letter = guess[i];
    if (left[letter] > 0) {
      marks[i] = 'yellow';
      left[letter] -= 1;
    }
  }
  return marks;
}

export function createEngine(random, mode) {
  const state = {
    screen: SCREEN_TITLE,
    mode, // 'story' | 'endless'
    rung: 1,
    boss: false,
    target: null,
    clue: '',
    revealed: [],
    guesses: [],
    input: '',
    hearts: HEARTS_START,
    score: 0,
    combo: 0,
    bestCombo: 0,
    solved: 0,
    timeLeft: 0,
    timeMax: 1,
    guessesLeft: GUESSES_PER_WORD,
    message: '',
    relicsOwned: [],
    relicOffer: null,
    doubleArmed: false,
    freeGuess: false,
    won: false,
    lastGain: 0,
    lastTarget: '',
  };

  function dealWord(length, avoid) {
    const entry = pickWord(random, WORDS_BY_LENGTH[length], avoid);
    state.target = entry.word;
    state.clue = entry.clue;
    state.revealed = Array(entry.word.length).fill(false);
    state.revealed[0] = true; // the first letter is always shown
    state.guesses = [];
    state.input = '';
    state.guessesLeft = GUESSES_PER_WORD + (state.freeGuess ? 1 : 0);
    state.freeGuess = false;
    state.timeMax = secondsForLength(length);
    state.timeLeft = state.timeMax;
    state.message = '';
  }

  function startWord() {
    const length = state.boss ? BOSS.length : lengthForRung(state.rung);
    dealWord(length, state.lastTarget);
    state.screen = SCREEN_PLAY;
  }

  function startGame() {
    state.rung = 1;
    state.boss = false;
    state.hearts = HEARTS_START;
    state.score = 0;
    state.combo = 0;
    state.bestCombo = 0;
    state.solved = 0;
    state.relicsOwned = [];
    state.relicOffer = null;
    state.doubleArmed = false;
    state.won = false;
    state.lastGain = 0;
    startWord();
  }

  function multiplier() {
    if (state.combo >= 4) return 3;
    if (state.combo >= 2) return 2;
    return 1;
  }

  function openRelicDraft() {
    const pool = RELICS.filter((r) => !(r.id === 'heart' && state.hearts >= HEARTS_MAX));
    state.relicOffer = shuffled(random, pool).slice(0, 3);
    state.screen = SCREEN_RELIC;
  }

  function solveWord() {
    const length = state.target.length;
    const base = SCORE.perLetter * length + Math.ceil(state.timeLeft) * SCORE.perSecondLeft;
    state.combo += 1;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    let gain = base * multiplier();
    if (state.doubleArmed) {
      gain *= 2;
      state.doubleArmed = false;
    }
    state.score += gain;
    state.lastGain = gain;
    state.solved += 1;
    state.lastTarget = state.target;
    if (state.mode === 'story' && state.solved >= RUNGS_TO_BOSS && !state.boss) {
      state.boss = true;
      startWord();
      state.message = 'BOSS WORD! 9 letters, 60 seconds — climb or fall!';
      return;
    }
    if (state.mode === 'story' && state.boss) {
      state.won = true;
      state.screen = SCREEN_OVER;
      return;
    }
    if (state.mode === 'story') {
      state.rung = Math.min(state.rung + 1, RUNGS_TO_BOSS);
      if (RELIC_RUNGS.includes(state.solved)) {
        openRelicDraft();
        return;
      }
    } else {
      state.rung = Math.min(state.rung + 1, RUNGS_TO_BOSS);
    }
    startWord();
  }

  function failWord(reason) {
    state.combo = 0;
    state.hearts -= 1;
    state.lastTarget = state.target;
    state.message = reason === 'time'
      ? `Time melted away! The word was ${state.target}.`
      : `Out of guesses! The word was ${state.target}.`;
    if (state.hearts <= 0) {
      state.won = false;
      state.screen = SCREEN_OVER;
      return;
    }
    // Slip one rung down: the next word is one letter SHORTER.
    state.rung = Math.max(1, state.rung - 1);
    startWord();
    state.message = state.message + ' You slip one rung down — a shorter word next.';
  }

  function submitGuess(word) {
    if (state.screen !== SCREEN_PLAY || !word) return false;
    const guess = word.toUpperCase();
    if (guess.length !== state.target.length) return false;
    if (!/^[A-Z]+$/.test(guess)) return false;
    const marks = markGuess(guess, state.target);
    state.guesses.push({ word: guess, marks });
    state.input = '';
    if (guess === state.target) {
      solveWord();
      return true;
    }
    state.guessesLeft -= 1;
    if (state.guessesLeft <= 0) failWord('guesses');
    return true;
  }

  function revealLetter() {
    for (let i = 1; i < state.revealed.length; i += 1) {
      if (!state.revealed[i]) {
        state.revealed[i] = true;
        return true;
      }
    }
    return false;
  }

  function chooseRelic(id) {
    if (state.screen !== SCREEN_RELIC || !state.relicOffer) return;
    const relic = state.relicOffer.find((r) => r.id === id);
    if (!relic) return;
    state.relicsOwned.push(relic.id);
    // Effects that shape the next word are armed first, then the word is dealt,
    // then effects that touch the fresh word apply to it — never to the solved one.
    if (relic.id === 'guess') state.freeGuess = true;
    if (relic.id === 'double') state.doubleArmed = true;
    if (relic.id === 'heart') state.hearts = Math.min(HEARTS_MAX, state.hearts + 1);
    state.relicOffer = null;
    startWord();
    if (relic.id === 'hint') revealLetter();
    if (relic.id === 'freeze') {
      state.timeMax += 15;
      state.timeLeft = state.timeMax;
    }
  }

  function tick(dt) {
    if (state.screen !== SCREEN_PLAY) return;
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      failWord('time');
    }
  }

  function typeLetter(letter) {
    if (state.screen !== SCREEN_PLAY) return;
    if (state.input.length < state.target.length) state.input += letter;
  }

  function backspace() {
    if (state.screen !== SCREEN_PLAY) return;
    state.input = state.input.slice(0, -1);
  }

  return {
    state,
    startGame,
    startWord,
    submitGuess,
    chooseRelic,
    revealLetter,
    tick,
    typeLetter,
    backspace,
    multiplier,
  };
}
