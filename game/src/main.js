// Boot and the one loop: input is drained every frame, the rope (the
// timer) advances in fixed 1/60 s steps, and the renderer paints what is
// there. The game moves between four screens: title, play, paused and
// game over.
//
// ?seed=N fixes the climb's start word. ?shot=start|play|climb|end
// (with &seed=N) stages that scene instead of running the loop, paints
// it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { DICTIONARY, candidates } from './validate.js';
import { createWorld, MODE_OVER, MODE_PAUSED, MODE_PLAY, MODE_TITLE } from './world.js';
import {
  BUTTONS,
  createRenderer,
  SCREEN_OVER,
  SCREEN_PAUSED,
  SCREEN_PLAY,
  SCREEN_TITLE,
} from './render.js';
import {
  EVENT_BACKSPACE,
  EVENT_CLICK,
  EVENT_HINT,
  EVENT_LETTER,
  EVENT_MUTE,
  EVENT_PAUSE,
  EVENT_RESTART,
  EVENT_SOUND,
  EVENT_START,
  EVENT_SUBMIT,
  createInput,
} from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world, seed);
  world.setBest(scene.best);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let best = readBest();
  world.setBest(best);
  let accumulator = 0;
  let last = performance.now();
  let lastFeedback = '';

  function announce() {
    const text = world.state.feedback.text;
    if (text !== lastFeedback) {
      status.textContent = text;
      lastFeedback = text;
    }
  }

  function startClimb() {
    world.startClimb();
    world.setBest(best);
    audio.start();
    announce();
  }

  function endClimb() {
    if (world.state.score > best) {
      best = world.state.score;
      world.setBest(best);
      saveBest(best);
    }
  }

  function inside(rect, x, y) {
    return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }

  function handleEvent(event) {
    const state = world.state;
    // The SOUND chip is clickable on every screen.
    if (event.type === EVENT_CLICK && inside(BUTTONS.sound, event.x, event.y)) {
      audio.toggleMute();
      return;
    }
    if (event.type === EVENT_SOUND) {
      audio.toggleMute();
      return;
    }
    if (event.type === EVENT_MUTE) {
      audio.toggleMute();
      return;
    }
    if (state.mode === MODE_TITLE) {
      if (
        event.type === EVENT_START ||
        event.type === EVENT_SUBMIT ||
        event.type === EVENT_RESTART ||
        event.type === EVENT_CLICK
      ) {
        startClimb();
      }
      return;
    }
    if (state.mode === MODE_PAUSED) {
      if (event.type === EVENT_PAUSE || event.type === EVENT_START || event.type === EVENT_CLICK) {
        world.resume();
        announce();
      } else if (event.type === EVENT_RESTART || event.type === EVENT_SUBMIT) startClimb();
      return;
    }
    if (state.mode === MODE_OVER) {
      if (
        event.type === EVENT_RESTART ||
        event.type === EVENT_START ||
        event.type === EVENT_SUBMIT ||
        (event.type === EVENT_CLICK && inside(BUTTONS.again, event.x, event.y))
      ) {
        startClimb();
      }
      return;
    }
    // MODE_PLAY
    if (event.type === EVENT_LETTER) {
      const need = world.targetLength();
      if (state.typed.length < need) {
        state.typed += event.ch;
        audio.type();
      }
    } else if (event.type === EVENT_RESTART) {
      // R is a letter first: words are full of Rs, so mid-climb R types
      // the letter. To restart a climb, pause first (Esc) or finish, then R.
      const need = world.targetLength();
      if (state.typed.length < need) {
        state.typed += 'R';
        audio.type();
      }
    } else if (event.type === EVENT_BACKSPACE) {
      state.typed = state.typed.slice(0, -1);
    } else if (event.type === EVENT_SUBMIT || event.type === EVENT_START) {
      // Enter or Space submits the typed word.
      if (state.typed.length > 0) {
        const result = world.submitWord(state.typed);
        if (result.ok) {
          if (result.summit) {
            audio.summit();
            endClimb();
          } else if (world.state.steps[world.state.steps.length - 1].landing) audio.land();
          else audio.climb(state.steps.length);
        } else if (result.reason !== 'empty' && result.reason !== 'not playing') {
          audio.wrong();
        }
        announce();
      }
    } else if (event.type === EVENT_CLICK) {
      if (inside(BUTTONS.submit, event.x, event.y)) {
        if (state.typed.length > 0) {
          const result = world.submitWord(state.typed);
          if (result.ok) {
            if (result.summit) {
              audio.summit();
              endClimb();
            } else if (world.state.steps[world.state.steps.length - 1].landing) audio.land();
            else audio.climb(state.steps.length);
          } else if (result.reason !== 'empty') audio.wrong();
          announce();
        }
      } else if (inside(BUTTONS.hint, event.x, event.y)) {
        if (world.useHint()) audio.type();
        announce();
      }
    } else if (event.type === EVENT_HINT) {
      if (world.useHint()) audio.type();
      announce();
    } else if (event.type === EVENT_PAUSE) {
      world.pause();
      announce();
    } else if (event.type === EVENT_RESTART) {
      startClimb();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    for (const event of input.drain()) handleEvent(event);
    if (world.state.mode === MODE_PLAY) {
      while (accumulator >= STEP) {
        const tick = world.tick(STEP);
        if (tick === 'tick') audio.tick();
        else if (tick === 'over') {
          audio.wrong();
          endClimb();
          announce();
        }
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, audio.muted);
  }

  // Leaving the tab pauses a running game rather than letting the rope run out unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && world.state.mode === MODE_PLAY) {
      world.pause();
      announce();
    }
  });

  announce();
  requestAnimationFrame(frame);
}

// For the play-test: the world, the dictionary and the legal next words.
window.__world = world;
window.__game = { DICTIONARY, candidates };
window.__screen = { SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER };

if (shot) runShot(shot);
else runGame();
