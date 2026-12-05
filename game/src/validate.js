// Word checks and scoring for TANGGA KATA. The dictionary is built
// from words.js, keeping only entries whose length matches their bucket,
// so a stray typo in the list can never break a climb. All lookups are
// case-insensitive; the game shows words in upper case.
import { RARE_LETTER_POINTS, STREAK_BONUS, POINTS_PER_LETTER, LANDING_FRACTION } from './config.js';
import { WORDS } from './words.js';

/** The playable dictionary: a Set per length, cleaned at load time. */
export const DICTIONARY = {};
for (const [length, list] of Object.entries(WORDS)) {
  const L = Number(length);
  const set = new Set();
  for (const word of list) {
    if (typeof word === 'string' && word.length === L && /^[a-z]+$/.test(word)) set.add(word);
  }
  DICTIONARY[L] = set;
}

/** True when the word is in the game's list at its own length. */
export function isRealWord(word) {
  const lower = word.toLowerCase();
  return DICTIONARY[lower.length]?.has(lower) ?? false;
}

/**
 * Words a player may legally play next: they start with `letter`, have
 * the wanted length, and have not been used yet this climb. Sorted, so a
 * hint is deterministic for a given climb.
 */
export function candidates(letter, length, used) {
  const first = letter.toLowerCase();
  const out = [];
  for (const word of DICTIONARY[length] ?? []) {
    if (word[0] === first && !used.has(word)) out.push(word);
  }
  return out.sort();
}

/** The first legal next word, or null when there is none. */
export function firstCandidate(letter, length, used) {
  return candidates(letter, length, used)[0] ?? null;
}

/**
 * Points for a climbed word: 10 per letter, a bonus for each rare
 * letter, and +5 for every step of the current streak past the first.
 * A landing (same length, only when no longer word exists) pays half.
 * A rally step pays double: the rally is lit by three clean climbs in
 * a row and spent on the next climb.
 */
export function scoreFor(word, streak, isLanding, rallyDouble = false) {
  const lower = word.toLowerCase();
  let points = POINTS_PER_LETTER * lower.length;
  for (const letter of lower) points += RARE_LETTER_POINTS[letter.toUpperCase()] ?? 0;
  points += STREAK_BONUS * Math.max(0, streak - 1);
  if (isLanding) points = Math.max(1, Math.floor(points * LANDING_FRACTION));
  if (rallyDouble) points *= 2;
  return points;
}

/** The rare letters inside a word, for the feedback line. */
export function rareLetters(word) {
  const found = [];
  for (const letter of word.toLowerCase()) {
    const upper = letter.toUpperCase();
    if (RARE_LETTER_POINTS[upper] && !found.includes(upper)) found.push(upper);
  }
  return found;
}
