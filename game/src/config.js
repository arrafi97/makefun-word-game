// TANGGA KATA — Word Staircase. Every tuning number and colour in one
// place. The playfield is a fixed 1280x720 logical area; the renderer
// scales it to the window, so no rule below depends on the screen size.
//
// THE GAME: climb a staircase of words. The game gives you a 3-letter
// word. Every next word must start with the LAST letter of the word
// before it, and be exactly ONE letter longer: 3, 4, 5, 6, 7, 8. Reach
// the 8-letter summit before the 120-second rope runs out.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds on the rope for one climb, from the first word to the summit. */
export const TIME_LIMIT = 120;

/** Word lengths of the six steps, from the foot of the stairs to the top. */
export const STEP_LENGTHS = [3, 4, 5, 6, 7, 8];

/** Points for a climbed step: 10 per letter of the word just played. */
export const POINTS_PER_LETTER = 10;

/** Bonus points for each rare letter inside a played word. */
export const RARE_LETTER_POINTS = { J: 8, Q: 8, X: 8, Z: 8, K: 4, V: 4 };

/** Extra points per climb in a row without a wrong guess or a hint. */
export const STREAK_BONUS = 5;

/** Clean climbs in a row that light the rally: the next climbed step
 *  then pays RALLY_MULTIPLIER times its points. A wrong guess or a
 *  hint puts the rally out before it pays. */
export const RALLY_STEPS = 3;
export const RALLY_MULTIPLIER = 2;

/** Points a wrong guess costs (score never drops below zero). */
export const WRONG_COST = 5;

/** Points a hint costs (score never drops below zero). */
export const HINT_COST = 15;

/** Bonus for reaching the summit, plus this many points per second left. */
export const SUMMIT_BONUS = 100;
export const SUMMIT_TIME_BONUS = 2;

/** A landing (same-length word, only when no longer word exists) pays half. */
export const LANDING_FRACTION = 0.5;

export const PALETTE = {
  backdrop: '#0e2f2b',
  backdropDeep: '#0a2320',
  panel: '#f6ead2',
  panelSoft: '#efe0c2',
  ink: '#1d2f2b',
  muted: '#5c6f6a',
  amber: '#e8a33d',
  amberDeep: '#c67f1d',
  green: '#2e9e6b',
  greenDeep: '#1f7a50',
  red: '#d95f4b',
  redDeep: '#b23e2c',
  teal: '#2f7d74',
  tealLight: '#7fc4b8',
  gold: '#f2c94c',
  stepDone: '#2e9e6b',
  stepCurrent: '#e8a33d',
  stepFuture: '#3d6b64',
  tile: '#fffaf0',
  tileEdge: '#d9c9a3',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'tangga-kata.best';
