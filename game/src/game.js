// Super Strikers — Mini Soccer Cup: the match itself.
// One clear job: the match flow — formations and kick-off, the live-play
// update (player movement, AI, actions, ball), goal celebrations, the
// full-time whistle and restarting. Rendering lives in render.js, the ball
// step in physics.js, the CPU brain in ai.js.

import { FORM, GOAL_CY, MATCH_LEN, PITCH } from './config.js';
import { G } from './state.js';
import { clamp, dist } from './util.js';
import { sfxClick, sfxGoal, sfxWhistle } from './audio.js';
import { keys, mouse } from './input.js';
import { aiThink, nearestToBall } from './ai.js';
import { kickTowardPoint, oppGoalX, passBall, shootBall, stepBall, teamHasBall } from './physics.js';

export function placeFormation(kickoffSide) {
  for (const side of ['you', 'cpu']) {
    const team = G.players[side];
    const flip = side === 'you' ? 0 : 1; // you on the left, cpu on the right
    for (let i = 0; i < team.length; i++) {
      const f = FORM[i];
      const fx = flip ? 1 - f.x : f.x;
      team[i].x = PITCH.x + fx * PITCH.w;
      team[i].y = PITCH.y + f.y * PITCH.h;
      team[i].vx = 0;
      team[i].vy = 0;
      team[i].kickCd = 0;
      team[i].stumble = 0;
      team[i].hasBall = false;
    }
  }
  G.ball.x = PITCH.x + PITCH.w / 2;
  G.ball.y = PITCH.y + PITCH.h / 2;
  G.ball.vx = 0;
  G.ball.vy = 0;
  G.ball.z = 0;
  G.ball.vz = 0;
  G.ball.spin = 0;
  G.ball.owner = null;
  G.ball.lastTouch = null;
  // Kick-off: a forward of the kicking-off side stands at the ball.
  const t = kickoffSide === 'you' ? G.players.you : G.players.cpu;
  t[5].x = G.ball.x + (kickoffSide === 'you' ? -22 : 22);
  t[5].y = G.ball.y;
  G.ball.owner = t[5];
  if (kickoffSide === 'you') G.activeIdx = 5;
}

export function resetMatch() {
  G.score = { you: 0, cpu: 0 };
  G.clock = MATCH_LEN;
  G.stats = { shotsYou: 0, shotsCpu: 0, possYou: 0, possCpu: 0 };
  G.confetti = [];
  G.shake = 0;
  G.flash = 0;
  placeFormation('you');
  G.state = 'play';
}

export function startMatch() {
  sfxClick();
  sfxWhistle(false);
  resetMatch();
}

export function onGoal(side) {
  G.score[side]++;
  G.goalScorer = side;
  G.state = 'goal';
  G.goalTimer = 2.4;
  G.shake = 9;
  G.flash = 1;
  G.lastGoalMsg = side === 'you' ? 'GOAL! BLUES SCORE!' : 'GOAL! REDS SCORE!';
  sfxGoal();
  // Confetti rain.
  G.confetti = [];
  const cols = ['#fbbf24', '#2563eb', '#dc2626', '#34d399', '#f472b6', '#ffffff'];
  for (let i = 0; i < 220; i++) {
    G.confetti.push({
      x: 1280 / 2 + (Math.random() - 0.5) * 500,
      y: 90 + Math.random() * 60,
      vx: (Math.random() - 0.5) * 4,
      vy: 1 + Math.random() * 3.5,
      c: cols[(Math.random() * cols.length) | 0],
      s: 3 + Math.random() * 5,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
    });
  }
}

export function endMatch() {
  G.state = 'fulltime';
  sfxWhistle(true);
}

export function updateGoal(dt) {
  G.elapsed += dt;
  G.goalTimer -= dt;
  for (const c of G.confetti) {
    c.x += c.vx;
    c.y += c.vy;
    c.r += c.vr;
    c.vy += 0.03;
  }
  if (G.goalTimer <= 0) {
    // The team that conceded kicks off again.
    placeFormation(G.goalScorer === 'you' ? 'cpu' : 'you');
    G.confetti = [];
    G.state = 'play';
  }
}

export function updatePlay(dt) {
  G.elapsed += dt;
  G.clock -= dt;
  if (G.clock <= 0) {
    G.clock = 0;
    endMatch();
    return;
  }

  // Possession stat (by which half the ball is in).
  if (G.ball.x < PITCH.x + PITCH.w / 2) G.stats.possCpu += dt;
  else G.stats.possYou += dt;

  // --- player-controlled movement ---
  const me = G.players.you[G.activeIdx];
  let mx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  let my = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
  const spd = keys.sprint ? 3.7 : 2.8;
  if (mx || my) {
    const n = Math.hypot(mx, my);
    mx /= n;
    my /= n;
    me.vx = mx * spd;
    me.vy = my * spd;
  } else {
    me.vx *= 0.82;
    me.vy *= 0.82;
  }

  // --- AI for everyone else ---
  for (const side of ['you', 'cpu']) {
    for (let i = 0; i < G.players[side].length; i++) {
      const p = G.players[side][i];
      if (side === 'you' && i === G.activeIdx) continue;
      aiThink(p);
    }
  }

  // --- integrate players, clamp to the pitch ---
  for (const side of ['you', 'cpu']) {
    for (const p of G.players[side]) {
      p.x = clamp(p.x + p.vx, PITCH.x + 8, PITCH.x + PITCH.w - 8);
      p.y = clamp(p.y + p.vy, PITCH.y + 8, PITCH.y + PITCH.h - 8);
      if (p.kickCd > 0) p.kickCd--;
      if (p.stumble > 0) p.stumble--;
    }
  }

  // --- auto-switch control to the nearest outfield player to the ball ---
  if (!teamHasBall('you') || G.ball.owner === me) {
    const ni = nearestToBall(G.players.you);
    if (ni !== 0 && ni !== G.activeIdx && dist(G.players.you[ni], G.ball) < dist(me, G.ball) - 6) {
      G.activeIdx = ni;
    }
  }
  if (keys.switchP) {
    keys.switchP = false;
    G.activeIdx = (G.activeIdx % 5) + 1;
  }

  // --- player actions (only when close to the ball) ---
  const dMe = dist(me, G.ball);
  if (dMe < 34 && me.kickCd <= 0) {
    if (keys.shoot) {
      keys.shoot = false;
      shootBall(me, { x: oppGoalX('you'), y: GOAL_CY + (Math.random() - 0.5) * 40 });
    } else if (keys.pass) {
      keys.pass = false;
      passBall(me);
    }
  }
  if (mouse.clicked) {
    mouse.clicked = false;
    if (dMe < 40 && me.kickCd <= 0) {
      const d = dist(G.ball, { x: mouse.cx, y: mouse.cy });
      kickTowardPoint(me, mouse.cx, mouse.cy, clamp(4 + d * 0.02, 5, 11));
    }
  }

  // --- ball physics ---
  stepBall(onGoal);

  // Clear stale hasBall flags.
  for (const side of ['you', 'cpu']) {
    for (const p of G.players[side]) p.hasBall = G.ball.owner === p;
  }
}
