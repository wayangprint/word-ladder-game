// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer lays the DOM out in it, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

export const HEARTS_START = 3;
export const HEARTS_MAX = 5;
export const GUESSES_PER_WORD = 3;
/** Solved words needed before the boss round opens. */
export const RUNGS_TO_BOSS = 6;
/** Boss word length and its own timer. */
export const BOSS = { length: 9, seconds: 60 };
/** Word length on rung r (1-based): rung 1 is 3 letters, rung 6 is 8 letters. */
export function lengthForRung(rung) {
  return 2 + rung;
}
/** Seconds on the melting timer for a word of this length. */
export function secondsForLength(length) {
  if (length >= BOSS.length) return BOSS.seconds;
  return 48 - 2 * length;
}
/** Relic draft opens after these rungs are solved. */
export const RELIC_RUNGS = [2, 4, 6];

export const SCORE = { perLetter: 100, perSecondLeft: 5 };

export const PALETTE = {
  backdrop: '#141021',
  panel: '#221a38',
  panelEdge: '#3d2f66',
  text: '#f5f1ff',
  muted: '#b3a8d6',
  accent: '#ffd23f',
  green: '#3fbf6f',
  yellow: '#e8b93c',
  grey: '#4a4360',
  red: '#e5534b',
  heart: '#ff5d8f',
  tile: '#2c2447',
  tileEdge: '#4d3f7d',
  key: '#332a52',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const BEST_KEY = 'word-ladder.best';
export const BEST_ENDLESS_KEY = 'word-ladder.best-endless';
