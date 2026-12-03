// Input only: physical keyboard plus the on-screen keyboard and every button.
// It calls the engine and asks the renderer to repaint; it owns no rules.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_RELIC, SCREEN_TITLE } from './engine.js';

export function createInput(root, engine, renderer, hooks) {
  const { onScreenChange } = hooks;

  function pressKey(key) {
    const s = engine.state;
    if (s.screen !== SCREEN_PLAY) return;
    if (key === 'ENTER') {
      if (s.input.length === s.target.length) engine.submitGuess(s.input);
      return;
    }
    if (key === 'BACK') {
      engine.backspace();
      return;
    }
    if (/^[A-Z]$/.test(key)) engine.typeLetter(key);
  }

  function onKeyDown(event) {
    const s = engine.state;
    if (event.key === 'Escape') {
      renderer.toggleHowto(false);
      return;
    }
    if (s.screen === SCREEN_TITLE && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      hooks.startMode('story');
      return;
    }
    if (s.screen === SCREEN_OVER && event.key === 'Enter') {
      hooks.startMode(engine.state.mode);
      return;
    }
    if (s.screen === SCREEN_RELIC && ['1', '2', '3'].includes(event.key)) {
      const offer = engine.state.relicOffer ?? [];
      const picked = offer[Number(event.key) - 1];
      if (picked) engine.chooseRelic(picked.id);
      onScreenChange();
      return;
    }
    if (s.screen !== SCREEN_PLAY) return;
    if (/^[a-zA-Z]$/.test(event.key)) pressKey(event.key.toUpperCase());
    else if (event.key === 'Enter') pressKey('ENTER');
    else if (event.key === 'Backspace') {
      event.preventDefault();
      pressKey('BACK');
    }
    // A key can flip the screen (solve → relic draft, fail → game over): repaint
    // at once instead of waiting for the next animation frame.
    onScreenChange();
  }

  function onClick(event) {
    const keyButton = event.target.closest('[data-key]');
    if (keyButton) {
      pressKey(keyButton.dataset.key);
      onScreenChange();
      return;
    }
    const relicButton = event.target.closest('[data-relic]');
    if (relicButton) {
      engine.chooseRelic(relicButton.dataset.relic);
      onScreenChange();
      return;
    }
    const action = event.target.closest('[data-action]');
    if (!action) return;
    const name = action.dataset.action;
    if (name === 'story' || name === 'endless') hooks.startMode(name);
    else if (name === 'again') hooks.startMode(engine.state.mode);
    else if (name === 'menu') hooks.toMenu();
    else if (name === 'howto') renderer.toggleHowto(true);
    else if (name === 'howto-close') renderer.toggleHowto(false);
    else if (name === 'howto-play') renderer.toggleHowto(false);
    onScreenChange();
  }

  window.addEventListener('keydown', onKeyDown);
  root.addEventListener('click', onClick);
  return { pressKey };
}
