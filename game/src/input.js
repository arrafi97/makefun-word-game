// Keyboard and mouse input. Every press becomes one queued event the
// main loop drains once per frame, so a press between two frames is never
// lost and never counted twice. Letters are queued as typed characters;
// the world decides what they mean for the current screen.
//
// NOTE: in a word game every letter is a gameplay key — H, P, M and R
// all appear inside words — so no letter is ever a hotkey while playing.
// The only keyboard actions are keys that can never be a letter: Escape
// pauses, Space starts or submits, and '?' asks for a hint. Mute is a
// clickable SOUND chip; restart lives on the pause and end screens.
export const EVENT_LETTER = 'letter';
export const EVENT_BACKSPACE = 'backspace';
export const EVENT_SUBMIT = 'submit';
export const EVENT_HINT = 'hint';
export const EVENT_PAUSE = 'pause';
export const EVENT_MUTE = 'mute';
export const EVENT_RESTART = 'restart';
export const EVENT_START = 'start';
export const EVENT_CLICK = 'click';
export const EVENT_SOUND = 'sound';

const LETTERS = new Set('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''));

export function createInput(canvas) {
  const queue = [];

  function push(event) {
    queue.push(event);
  }

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const code = event.code;
    if (code === 'Space') {
      if (!event.repeat) push({ type: EVENT_START });
      event.preventDefault();
    } else if (code === 'Enter') {
      if (!event.repeat) push({ type: EVENT_SUBMIT });
      event.preventDefault();
    } else if (code === 'Backspace') {
      if (!event.repeat) push({ type: EVENT_BACKSPACE });
      event.preventDefault();
    } else if (code === 'Escape') {
      if (!event.repeat) push({ type: EVENT_PAUSE });
    } else if (event.key === '?') {
      if (!event.repeat) push({ type: EVENT_HINT });
    } else if (code === 'KeyR') {
      // R restarts from the title, pause and end screens; while a climb
      // is running it is a letter, handled by the main loop.
      if (!event.repeat) push({ type: EVENT_RESTART });
    } else if (code.startsWith('Key') && LETTERS.has(code.slice(3))) {
      if (!event.repeat) push({ type: EVENT_LETTER, ch: code.slice(3) });
      event.preventDefault();
    }
  });

  // A key released while the tab is hidden never sends keyup; this game
  // queues one-shot presses only, so there is nothing held to clear.
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    push({
      type: EVENT_CLICK,
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    });
  });

  return {
    /** All events since the last call, in the order they arrived. */
    drain() {
      return queue.splice(0, queue.length);
    },
  };
}
