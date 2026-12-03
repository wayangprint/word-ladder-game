// A small seeded generator (mulberry32): the same seed always deals the same words,
// so a staged screenshot is the same frame every time it is taken.
/** @returns {( ) => number} a function returning a float in [0, 1). */
export function createRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one element of `items` with `random`, without repeating the last pick. */
export function pickWord(random, items, avoid) {
  if (items.length === 1) return items[0];
  let choice = items[Math.floor(random() * items.length)];
  let guard = 0;
  while (choice.word === avoid && guard < 20) {
    choice = items[Math.floor(random() * items.length)];
    guard += 1;
  }
  return choice;
}

/** A shuffled copy of `items` (Fisher-Yates) driven by `random`. */
export function shuffled(random, items) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}
