// The screenshot scenes behind ?shot=start|play|climb|end. Each one plays
// the real rules forward from a fresh climb, steered by a simple
// autopilot that picks a legal word from the game's own dictionary, so
// the frame is what a short game really looks like and the same seed
// always gives the same frame.
import { STEP } from './config.js';
import { candidates } from './validate.js';
import { createRandom, pickOne } from './random.js';

const PLAY_CLIMBS = 2;
const CLIMB_CLIMBS = 3;

/** Play `count` legal words, then leave a partial next word typed. When no
 *  longer word exists from the required letter, the landing (same length)
 *  is played instead, exactly as the game allows. */
function climbSteps(world, random, count) {
  for (let i = 0; i < count; i += 1) {
    const state = world.state;
    const letter = world.requiredLetter();
    const need = world.targetLength();
    let options = candidates(letter, need, state.used);
    if (options.length === 0) options = candidates(letter, need - 1, state.used);
    const word = options.length > 0 ? pickOne(random, options) : null;
    if (!word) return false;
    const result = world.submitWord(word);
    if (!result.ok) return false;
  }
  return true;
}

function leavePartialWord(world) {
  const state = world.state;
  if (state.mode !== 'play') return;
  const letter = world.requiredLetter();
  const need = world.targetLength();
  let options = candidates(letter, need, state.used);
  if (options.length === 0) options = candidates(letter, need - 1, state.used);
  if (options.length === 0) return;
  const word = options[0];
  state.typed = word.slice(0, Math.min(3, word.length)).toUpperCase();
}

/** The cover: the whole next word typed, one keypress from a climb —
 *  the frame reads as a game about to score, not one waiting. */
function leaveFullWord(world) {
  const state = world.state;
  if (state.mode !== 'play') return;
  const letter = world.requiredLetter();
  const need = world.targetLength();
  let options = candidates(letter, need, state.used);
  if (options.length === 0) options = candidates(letter, need - 1, state.used);
  if (options.length === 0) return;
  state.typed = options[0].toUpperCase();
}

/**
 * Set `world` to the named scene and return the best score to show.
 * start: the title screen with its how-to-play panel.
 * play: three steps climbed, the next word fully typed and ready to
 *   submit (the cover: a game a beat away from scoring).
 * climb: four steps climbed including a landing, the rally lit, the
 *   summit word half typed.
 * end: the summit reached, with the final score on screen.
 */
export function stageShot(name, world, seed) {
  const random = createRandom((seed + 7) | 0);
  if (name !== 'play' && name !== 'climb' && name !== 'end') {
    world.toTitle();
    world.setBest(0);
    return { best: 0 };
  }
  world.startClimb();
  if (name === 'end') {
    climbSteps(world, random, 5);
    world.setBest(world.state.score);
    return { best: world.state.score };
  }
  const count = name === 'climb' ? CLIMB_CLIMBS : PLAY_CLIMBS;
  climbSteps(world, random, count);
  world.state.timeLeft = name === 'climb' ? 41 : 87;
  world.setBest(world.state.score + 40);
  if (name === 'play') leaveFullWord(world);
  else leavePartialWord(world);
  return { best: world.state.score + 40 };
}

export { STEP };
