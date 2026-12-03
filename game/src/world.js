// The climb itself: one word staircase from 3 letters to the 8-letter
// summit. The world is pure state — no canvas, no sound — so the
// screenshot stager and the play-test can drive it exactly like a player.
import {
  HINT_COST,
  STEP_LENGTHS,
  SUMMIT_BONUS,
  SUMMIT_TIME_BONUS,
  TIME_LIMIT,
  WRONG_COST,
} from './config.js';
import {
  DICTIONARY,
  candidates,
  firstCandidate,
  isRealWord,
  rareLetters,
  scoreFor,
} from './validate.js';
import { pickOne } from './random.js';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_PAUSED = 'paused';
export const MODE_OVER = 'over';

export function createWorld(random) {
  const state = {
    mode: MODE_TITLE,
    steps: [],
    used: new Set(),
    typed: '',
    feedback: { text: 'Press SPACE to climb.', kind: 'info' },
    score: 0,
    streak: 0,
    best: 0,
    timeLeft: TIME_LIMIT,
    hintsUsed: 0,
    wrongCount: 0,
    summit: false,
    endReason: null,
    summitBonus: 0,
    lastTickSecond: -1,
  };

  /** The letter the next word must start with: the last letter climbed. */
  function requiredLetter() {
    const last = state.steps[state.steps.length - 1];
    return last ? last.word[last.word.length - 1].toUpperCase() : '';
  }

  /** The length the next word must be: one letter longer each step. */
  function targetLength() {
    return STEP_LENGTHS[state.steps.length] ?? 0;
  }

  /** True when no longer word exists from the required letter, so a word
   *  of the same length as the last one counts as a landing instead. */
  function canLand() {
    if (state.steps.length === 0) return false;
    return candidates(requiredLetter(), targetLength(), state.used).length === 0;
  }

  function setFeedback(text, kind) {
    state.feedback = { text, kind };
  }

  function startClimb() {
    // Every 3-letter word in the list has a way up (verified when the
    // list was cleaned), so any start word leaves the climb playable.
    const start = pickOne(random, [...DICTIONARY[3]]);
    state.steps = [{ word: start.toUpperCase(), length: 3, landing: false, points: 0 }];
    state.used = new Set([start]);
    state.typed = '';
    state.score = 0;
    state.streak = 0;
    state.timeLeft = TIME_LIMIT;
    state.hintsUsed = 0;
    state.wrongCount = 0;
    state.summit = false;
    state.endReason = null;
    state.summitBonus = 0;
    state.lastTickSecond = -1;
    state.mode = MODE_PLAY;
    const next = requiredLetter();
    setFeedback(
      `Climb from ${start.toUpperCase()}! Next: a 4-letter word starting with ${next}.`,
      'info',
    );
    return state;
  }

  function wrong(reason) {
    state.score = Math.max(0, state.score - WRONG_COST);
    state.streak = 0;
    state.wrongCount += 1;
    setFeedback(reason, 'bad');
    return { ok: false, reason };
  }

  function submitWord(raw) {
    if (state.mode !== MODE_PLAY) return { ok: false, reason: 'not playing' };
    const word = raw.trim().toLowerCase();
    if (word.length === 0) {
      setFeedback('Type a word first, then press Enter.', 'info');
      return { ok: false, reason: 'empty' };
    }
    const need = targetLength();
    const letter = requiredLetter();
    const landing = canLand();
    if (state.used.has(word)) {
      return wrong(`Already climbed with ${word.toUpperCase()} — find a fresh word.`);
    }
    if (word[0] !== letter.toLowerCase()) {
      return wrong(`Must start with ${letter} — the last letter of ${state.steps[state.steps.length - 1].word}.`);
    }
    const isLandingWord = landing && word.length === need - 1;
    if (word.length !== need && !isLandingWord) {
      return wrong(
        landing
          ? `Must be ${need} letters — or ${need - 1} for a landing, since no ${need}-letter word starts with ${letter}.`
          : `Must be ${need} letters — one longer than ${state.steps[state.steps.length - 1].word}.`,
      );
    }
    if (!isRealWord(word)) {
      return wrong(`Not in the word list — try another ${need}-letter word starting with ${letter}.`);
    }
    const newStreak = state.streak + 1;
    const points = scoreFor(word, newStreak, isLandingWord);
    state.streak = newStreak;
    state.score += points;
    state.steps.push({
      word: word.toUpperCase(),
      length: word.length,
      landing: isLandingWord,
      points,
    });
    state.used.add(word);
    state.typed = '';
    const rare = rareLetters(word);
    const rareNote = rare.length > 0 ? ` • rare ${rare.join(', ')}` : '';
    if (state.steps.length >= STEP_LENGTHS.length) {
      state.summit = true;
      state.endReason = 'summit';
      state.summitBonus = SUMMIT_BONUS + SUMMIT_TIME_BONUS * Math.ceil(state.timeLeft);
      state.score += state.summitBonus;
      state.mode = MODE_OVER;
      setFeedback(
        `SUMMIT! ${word.toUpperCase()} +${points}${rareNote} • time bonus +${state.summitBonus}`,
        'good',
      );
      return { ok: true, points, summit: true };
    }
    const nextLetter = requiredLetter();
    const nextNeed = targetLength();
    const nextIsLanding = candidates(nextLetter, nextNeed, state.used).length === 0;
    const nextText = nextIsLanding
      ? `Next: ${nextNeed - 1} letters from ${nextLetter} (landing — no ${nextNeed}-letter word starts with ${nextLetter}).`
      : `Next: ${nextNeed} letters from ${nextLetter}.`;
    setFeedback(
      isLandingWord
        ? `LANDING! ${word.toUpperCase()} +${points}${rareNote} — no ${need}-letter word starts with ${letter}. ${nextText}`
        : `CLIMBED! ${word.toUpperCase()} +${points}${rareNote} • streak ${newStreak}. ${nextText}`,
      'good',
    );
    return { ok: true, points, summit: false };
  }

  function useHint() {
    if (state.mode !== MODE_PLAY) return null;
    const letter = requiredLetter();
    const need = targetLength();
    const word =
      firstCandidate(letter, need, state.used) ??
      (canLand() ? firstCandidate(letter, need - 1, state.used) : null);
    if (!word) {
      setFeedback(`No word left from ${letter} — press R for a new climb.`, 'bad');
      return null;
    }
    state.score = Math.max(0, state.score - HINT_COST);
    state.streak = 0;
    state.hintsUsed += 1;
    state.typed = word.toUpperCase();
    setFeedback(`HINT: ${word.toUpperCase()} is ready — press Enter to climb (−${HINT_COST}).`, 'hint');
    return word.toUpperCase();
  }

  /** Advance the rope. Returns 'tick' when a last-seconds tick should sound. */
  function tick(dt) {
    if (state.mode !== MODE_PLAY) return null;
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      state.endReason = 'time';
      state.mode = MODE_OVER;
      setFeedback(
        `TIME'S UP — you reached step ${state.steps.length} of ${STEP_LENGTHS.length}. Press R to climb again.`,
        'bad',
      );
      return 'over';
    }
    const second = Math.ceil(state.timeLeft);
    if (state.timeLeft <= 10 && second !== state.lastTickSecond) {
      state.lastTickSecond = second;
      return 'tick';
    }
    return null;
  }

  return {
    state,
    requiredLetter,
    targetLength,
    canLand,
    startClimb,
    submitWord,
    useHint,
    tick,
    setBest(best) {
      state.best = best;
    },
    pause() {
      if (state.mode === MODE_PLAY) {
        state.mode = MODE_PAUSED;
        setFeedback('Paused — press P to keep climbing.', 'info');
      }
    },
    resume() {
      if (state.mode === MODE_PAUSED) {
        state.mode = MODE_PLAY;
        setFeedback('Climbing again — the rope is running!', 'info');
      }
    },
    toTitle() {
      state.mode = MODE_TITLE;
      state.steps = [];
      state.used = new Set();
      state.typed = '';
      state.timeLeft = TIME_LIMIT;
      state.summit = false;
      state.endReason = null;
      setFeedback('Press SPACE to climb.', 'info');
    },
  };
}
