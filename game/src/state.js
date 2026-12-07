// Super Strikers — Mini Soccer Cup: the single shared mutable game state.
// Every module reads and writes this one object, so there is no hidden state
// scattered across files. Nothing here draws or simulates; it only holds data.

import { FORM, GOAL_CY, MATCH_LEN, PITCH, W, H } from './config.js';

// Match phase: 'menu' | 'play' | 'goal' | 'fulltime' | 'paused'
export const G = {
  state: 'menu',
  pausedFrom: 'play',
  score: { you: 0, cpu: 0 },
  clock: MATCH_LEN,
  goalTimer: 0,
  goalScorer: null, // 'you' | 'cpu' — who scored the goal being celebrated
  confetti: [],
  shake: 0,
  elapsed: 0, // total running seconds (drives menu/crowd/idle animation)
  lastGoalMsg: '',
  stats: { shotsYou: 0, shotsCpu: 0, possYou: 0, possCpu: 0 },
  muted: false,
  flash: 0, // white flash on a goal, fades out
  players: { you: [], cpu: [] },
  activeIdx: 5, // index of the player-controlled outfield Blue
  ball: {
    x: PITCH.x + PITCH.w / 2,
    y: PITCH.y + PITCH.h / 2,
    vx: 0, vy: 0, r: 8,
    z: 0, vz: 0, spin: 0, // z = height above the ground (lifted shots)
    lastTouch: null,
    owner: null, // player currently dribbling the ball, or null when loose
  },
};

export function makeTeam(side) {
  const arr = [];
  for (let i = 0; i < FORM.length; i++) {
    arr.push({
      side,
      num: i + 1,
      role: FORM[i].role,
      x: 0, y: 0, vx: 0, vy: 0, r: 13,
      fx: FORM[i].x, fy: FORM[i].y, // formation anchor (fractions of pitch)
      kickCd: 0, // frames until this player may kick again
      hasBall: false,
      stumble: 0, // frames of "just challenged" wobble
      possT: 0, // frames the goalkeeper has held the ball (punt timer)
    });
  }
  return arr;
}

G.players.you = makeTeam('you');
G.players.cpu = makeTeam('cpu');

// The stadium crowd: 520 pre-generated dots in the top and bottom stands,
// each with a colour, a phase and a size. Generated once, never re-rolled.
export const crowd = [];
(function buildCrowd() {
  const cols = ['#f87171', '#fbbf24', '#34d399', '#60a5fa', '#f472b6', '#a78bfa', '#f8fafc', '#fb923c'];
  for (let i = 0; i < 520; i++) {
    const side = i % 2 === 0 ? 'top' : 'bottom';
    crowd.push({
      x: 30 + Math.random() * (W - 60),
      y: side === 'top' ? 8 + Math.random() * 52 : H - 58 + Math.random() * 28,
      c: cols[(Math.random() * cols.length) | 0],
      ph: Math.random() * Math.PI * 2,
      s: 2.2 + Math.random() * 2.2,
    });
  }
})();

export { GOAL_CY };
