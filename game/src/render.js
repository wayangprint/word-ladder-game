// Drawing only: the engine's state in, pixels out. The whole game is DOM inside a
// fixed 1280x720 stage, scaled to fit the window, so the screenshots read the same
// at any window size. render(state) is cheap and idempotent: it only writes a region
// when its HTML actually changed.
import { FIELD, RUNGS_TO_BOSS } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_RELIC, SCREEN_TITLE } from './engine.js';

const KEY_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

function heartsLine(hearts) {
  return '♥'.repeat(hearts) + '♡'.repeat(Math.max(0, 5 - hearts));
}

function esc(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;');
}

export function createRenderer(root) {
  const stage = root.querySelector('#stage');
  const titleScreen = root.querySelector('#screen-title');
  const playScreen = root.querySelector('#screen-play');
  const relicScreen = root.querySelector('#screen-relic');
  const overScreen = root.querySelector('#screen-over');
  const howto = root.querySelector('#howto');
  const cache = new Map();

  function fit() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
  }
  window.addEventListener('resize', fit);
  fit();

  function setHtml(el, key, html) {
    if (cache.get(key) !== html) {
      cache.set(key, html);
      el.innerHTML = html;
    }
  }

  function show(screen, state) {
    titleScreen.hidden = screen !== SCREEN_TITLE;
    playScreen.hidden = screen !== SCREEN_PLAY;
    relicScreen.hidden = screen !== SCREEN_RELIC;
    overScreen.hidden = screen !== SCREEN_OVER;
    if (screen === SCREEN_TITLE) renderTitle(state);
    if (screen === SCREEN_PLAY) renderPlay(state);
    if (screen === SCREEN_RELIC) renderRelic(state);
    if (screen === SCREEN_OVER) renderOver(state);
  }

  function renderTitle(state) {
    setHtml(root.querySelector('#title-best'), 'best',
      state.best > 0 ? `Best score: <b>${state.best}</b> &nbsp;·&nbsp; Best Endless: <b>${state.bestEndless}</b>` : 'First climb? Read the twist below — it is the whole game.');
    setHtml(root.querySelector('#title-ladder'), 'ladder',
      ['CAT', 'MOON', 'APPLE', 'BANANA', 'BALLOON', 'ELEPHANT'].map((w, i) =>
        `<span class="ladder-word" style="font-size:${15 + i * 3}px">${w}</span>`).join('<span class="ladder-arrow">▲ grows ▲</span>'));
  }

  function renderPlay(state) {
    const s = state;
    const timerPct = Math.max(0, Math.min(100, (s.timeLeft / s.timeMax) * 100));
    const timerClass = s.timeLeft <= 10 ? 'timer low' : 'timer';
    setHtml(root.querySelector('#hud'), 'hud',
      `<div class="hud-item"><span class="hud-label">SCORE</span><span class="hud-value">${s.score}</span></div>` +
      `<div class="hud-item"><span class="hud-label">COMBO</span><span class="hud-value">×${s.combo >= 4 ? 3 : s.combo >= 2 ? 2 : 1}</span></div>` +
      `<div class="hud-item"><span class="hud-label">HEARTS</span><span class="hud-value hearts">${heartsLine(s.hearts)}</span></div>` +
      `<div class="hud-item"><span class="hud-label">${s.boss ? 'BOSS' : 'RUNG'}</span><span class="hud-value">${s.boss ? 'BOSS · 9' : `${s.rung}/${RUNGS_TO_BOSS}`}</span></div>` +
      `<div class="hud-item timer-wrap"><span class="hud-label">TIME ${Math.ceil(s.timeLeft)}s</span><div class="${timerClass}"><div class="timer-fill" style="width:${timerPct}%"></div></div></div>`);
    setHtml(root.querySelector('#clue'), 'clue',
      `<div class="clue-label">${s.boss ? '👑 BOSS WORD — ' : ''}CLUE · ${s.target ? s.target.length : ''} LETTERS · ${s.guessesLeft} ${s.guessesLeft === 1 ? 'guess' : 'guesses'} left</div>` +
      `<div class="clue-text">“${esc(s.clue)}”</div>`);
    // Word slots: revealed letters shown; the current input fills the empty slots.
    const input = s.input.toUpperCase();
    let inputAt = 0;
    const slots = s.target ? s.target.split('').map((letter, i) => {
      if (s.revealed[i]) return `<span class="slot revealed">${letter}</span>`;
      if (inputAt < input.length) {
        const ch = input[inputAt];
        inputAt += 1;
        return `<span class="slot typed">${ch}</span>`;
      }
      return '<span class="slot">·</span>';
    }).join('') : '';
    setHtml(root.querySelector('#slots'), 'slots', slots);
    // Past guesses: one row of coloured tiles each, green/yellow/grey feedback.
    const rows = s.guesses.map((g) => `<div class="guess-row">` +
      g.word.split('').map((ch, i) => `<span class="tile ${g.marks[i]}">${ch}</span>`).join('') +
      `</div>`).join('');
    setHtml(root.querySelector('#board'), 'board',
      rows || '<div class="board-hint">Type a word, press ENTER — green = right letter, right spot · yellow = in the word, wrong spot · grey = not in it.</div>');
    // The ladder tracker: every rung as a step, solved ones ticked, the current one lit.
    const steps = [];
    for (let r = 1; r <= RUNGS_TO_BOSS; r += 1) {
      const len = 2 + r;
      const cls = s.boss || r < s.rung ? 'done' : (!s.boss && r === s.rung ? 'now' : '');
      const mark = s.boss || r < s.rung ? '✓ ' : '';
      steps.push(`<span class="rung-step ${cls}">${mark}${len} letters</span>`);
    }
    steps.push(`<span class="rung-step boss-step${s.boss ? ' now' : ''}">${s.boss ? '👑 ' : ''}BOSS · 9</span>`);
    setHtml(root.querySelector('#ladder-track'), 'ladder', steps.join('<span style="color:#4d3f7d;align-self:center">›</span>'));
    setHtml(root.querySelector('#message'), 'message',
      s.message ? `<div class="message">${esc(s.message)}</div>` : '');
    setHtml(root.querySelector('#relics-owned'), 'relics',
      s.relicsOwned.length
        ? `<div class="relics-line">Relics: ${s.relicsOwned.map((r) => `<span class="relic-chip">${esc(r)}</span>`).join(' ')}</div>`
        : '');
    renderKeyboard(s);
  }

  function renderKeyboard(s) {
    const best = {};
    for (const g of s.guesses) {
      g.word.split('').forEach((ch, i) => {
        const rank = { grey: 1, yellow: 2, green: 3 }[g.marks[i]];
        if (!best[ch] || rank > best[ch]) best[ch] = rank;
      });
    }
    const rankName = { 1: 'grey', 2: 'yellow', 3: 'green' };
    const html = KEY_ROWS.map((row) => `<div class="key-row">` +
      row.split('').map((ch) => {
        const cls = best[ch] ? ` ${rankName[best[ch]]}` : '';
        return `<button class="key${cls}" data-key="${ch}">${ch}</button>`;
      }).join('') + `</div>`).join('') +
      `<div class="key-row"><button class="key wide" data-key="ENTER">ENTER ⏎</button>` +
      `<button class="key wide" data-key="BACK">⌫ BACK</button></div>`;
    setHtml(root.querySelector('#keyboard'), 'keys', html);
  }

  function renderRelic(state) {
    const s = state;
    const cards = (s.relicOffer ?? []).map((r, i) =>
      `<button class="relic-card" data-relic="${r.id}"><span class="relic-key">press ${i + 1}</span><span class="relic-name">${esc(r.name)}</span><span class="relic-text">${esc(r.text)}</span></button>`).join('');
    setHtml(root.querySelector('#relic-cards'), 'relicCards',
      `<div class="relic-title">🎁 RELIC DRAFT — pick one, it applies at once</div><div class="relic-row">${cards}</div>` +
      `<div class="relic-sub">Solved ${s.solved} words · Score ${s.score} · Next word grows to ${s.rung + 1 <= RUNGS_TO_BOSS ? s.rung + 1 + 2 : 8} letters</div>`);
  }

  function renderOver(state) {
    const s = state;
    setHtml(root.querySelector('#over-body'), 'over',
      `<div class="over-title">${s.won ? '🏆 YOU CONQUERED THE LADDER!' : '💔 THE LADDER WINS THIS TIME'}</div>` +
      `<div class="over-sub">${s.won ? 'Boss word solved — every rung climbed, 3 letters to 9.' : `The word was ${esc(s.lastTarget || '')}. The ladder shrinks back to 3 letters.`}</div>` +
      `<div class="over-stats"><div><span class="hud-label">FINAL SCORE</span><b>${s.score}</b></div>` +
      `<div><span class="hud-label">WORDS SOLVED</span><b>${s.solved}</b></div>` +
      `<div><span class="hud-label">BEST STREAK</span><b>${s.bestCombo}</b></div>` +
      `<div><span class="hud-label">BEST</span><b>${s.best}</b></div></div>` +
      `<div class="over-buttons"><button class="btn primary" data-action="again">▶ PLAY AGAIN</button>` +
      `<button class="btn" data-action="menu">MENU</button></div>`);
  }

  function toggleHowto(open) {
    howto.hidden = !open;
  }

  return { show, toggleHowto, fit, stage };
}
