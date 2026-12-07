// Super Strikers — Mini Soccer Cup: ball physics and every way the ball moves.
// Kicks (shoot / pass / goalkeeper punt / click-to-kick) plus the per-frame
// ball step: dribbling, friction, lifted shots, wall bounces, goal detection
// and player pickups. Goalkeepers parry hard shots firmly away from goal and
// punt clearances after holding the ball, so play never stalls at the goal line.

import { GOAL_CY, GOAL_DEPTH, GOAL_H, PITCH } from './config.js';
import { G } from './state.js';
import { clamp, dist } from './util.js';
import { sfxKick } from './audio.js';

export function oppGoalX(side) {
  return side === 'you' ? PITCH.x + PITCH.w : PITCH.x;
}

export function ownGoalX(side) {
  return side === 'you' ? PITCH.x : PITCH.x + PITCH.w;
}

export function teamHasBall(side) {
  return !!(G.ball.owner && G.ball.owner.side === side);
}

export function shootBall(p, target) {
  const dx = target.x - G.ball.x;
  const dy = target.y - G.ball.y;
  const d = Math.hypot(dx, dy) || 1;
  // Aim with a little error; stronger when closer.
  const err = (Math.random() - 0.5) * (d > 260 ? 120 : 46);
  const power = clamp(11.5 - d * 0.004, 8.5, 11.5);
  G.ball.vx = (dx / d) * power;
  G.ball.vy = ((dy + err) / d) * power;
  G.ball.vz = 2.2 + Math.random() * 1.2; // lift — ball rises, shadow stays
  G.ball.owner = null;
  p.kickCd = 22;
  if (p.side === 'you') G.stats.shotsYou++;
  else G.stats.shotsCpu++;
  G.ball.lastTouch = p.side;
  sfxKick(power / 11);
}

export function puntBall(p) {
  // Goalkeeper clearance: long ball to the furthest-forward teammate.
  const team = G.players[p.side];
  let best = null;
  let bestX = p.side === 'you' ? -1e9 : 1e9;
  for (const t of team) {
    if (t === p || t.role === 'GK') continue;
    if (p.side === 'you' ? t.x > bestX : t.x < bestX) {
      bestX = t.x;
      best = t;
    }
  }
  const tx = best ? best.x : PITCH.x + PITCH.w / 2;
  const ty = best ? best.y : GOAL_CY;
  const dx = tx - G.ball.x;
  const dy = ty - G.ball.y;
  const d = Math.hypot(dx, dy) || 1;
  G.ball.vx = (dx / d) * 8.5;
  G.ball.vy = (dy / d) * 8.5;
  G.ball.vz = 1.8;
  G.ball.owner = null;
  p.kickCd = 25;
  G.ball.lastTouch = p.side;
  sfxKick(0.6);
}

export function passBall(p) {
  const team = G.players[p.side];
  const goalX = oppGoalX(p.side);
  let best = null;
  let bestScore = -1e9;
  for (const t of team) {
    if (t === p || t.role === 'GK') continue;
    const fwd = goalX > p.x ? t.x - p.x : p.x - t.x;
    const d = dist(p, t);
    const s = fwd * 1.4 - d * 0.5 + Math.random() * 40;
    if (s > bestScore) {
      bestScore = s;
      best = t;
    }
  }
  if (!best) return;
  // Lead the receiver slightly.
  const tx = best.x + best.vx * 8;
  const ty = best.y + best.vy * 8;
  const dx = tx - G.ball.x;
  const dy = ty - G.ball.y;
  const d = Math.hypot(dx, dy) || 1;
  const power = clamp(d * 0.055, 4.5, 8.5);
  G.ball.vx = (dx / d) * power;
  G.ball.vy = (dy / d) * power;
  G.ball.vz = 0.6;
  G.ball.owner = null;
  p.kickCd = 18;
  G.ball.lastTouch = p.side;
  sfxKick(0.4);
}

export function kickTowardPoint(p, px, py, power) {
  const dx = px - G.ball.x;
  const dy = py - G.ball.y;
  const d = Math.hypot(dx, dy) || 1;
  G.ball.vx = (dx / d) * power;
  G.ball.vy = (dy / d) * power;
  G.ball.vz = d > 300 ? 2.0 : 0.5;
  G.ball.owner = null;
  p.kickCd = 20;
  if (p.side === 'you') G.stats.shotsYou++;
  G.ball.lastTouch = p.side;
  sfxKick(power / 11);
}

// One frame of ball movement. onGoal(side) is called when the ball crosses a
// goal line inside the mouth, low enough to count.
export function stepBall(onGoal) {
  const ball = G.ball;

  if (ball.owner) {
    // Dribble: the ball rides just ahead of its carrier.
    const o = ball.owner;
    const sp = Math.hypot(o.vx, o.vy) || 0.001;
    const nx = o.vx / sp;
    const ny = o.vy / sp;
    const ahead = sp > 0.4 ? 20 : 14;
    ball.x = o.x + nx * ahead;
    ball.y = o.y + ny * ahead;
    ball.vx = 0;
    ball.vy = 0;
    ball.z = 0;
    ball.spin += sp * 0.05;
    return;
  }

  ball.x += ball.vx;
  ball.y += ball.vy;
  ball.vx *= 0.985;
  ball.vy *= 0.985;
  if (Math.abs(ball.vx) < 0.05) ball.vx = 0;
  if (Math.abs(ball.vy) < 0.05) ball.vy = 0;
  // Vertical (height) simulation: lifted shots rise and fall back to ground.
  ball.z += ball.vz;
  ball.vz -= 0.22;
  if (ball.z <= 0) {
    ball.z = 0;
    ball.vz = 0;
  }
  ball.spin += Math.hypot(ball.vx, ball.vy) * 0.06;

  // Walls — except the goal mouths.
  const inMouth = Math.abs(ball.y - GOAL_CY) < GOAL_H / 2 - ball.r;
  if (ball.x < PITCH.x + ball.r) {
    if (!(inMouth && ball.z < 14)) {
      ball.x = PITCH.x + ball.r;
      ball.vx = Math.abs(ball.vx) * 0.62;
    }
  }
  if (ball.x > PITCH.x + PITCH.w - ball.r) {
    if (!(inMouth && ball.z < 14)) {
      ball.x = PITCH.x + PITCH.w - ball.r;
      ball.vx = -Math.abs(ball.vx) * 0.62;
    }
  }
  if (ball.y < PITCH.y + ball.r) {
    ball.y = PITCH.y + ball.r;
    ball.vy = Math.abs(ball.vy) * 0.62;
  }
  if (ball.y > PITCH.y + PITCH.h - ball.r) {
    ball.y = PITCH.y + PITCH.h - ball.r;
    ball.vy = -Math.abs(ball.vy) * 0.62;
  }

  // Goal detection — ball fully past the line inside the mouth, low enough.
  if (ball.x <= PITCH.x - 2 && inMouth && ball.z < 14) {
    onGoal('cpu');
    return;
  } else if (ball.x >= PITCH.x + PITCH.w + 2 && inMouth && ball.z < 14) {
    onGoal('you');
    return;
  } else {
    // Clamp inside the net so the ball doesn't fly forever.
    ball.x = clamp(ball.x, PITCH.x - GOAL_DEPTH, PITCH.x + PITCH.w + GOAL_DEPTH);
  }

  // Player pickups (only when the ball is on the ground).
  if (ball.z < 12) {
    outer:
    for (const side of ['you', 'cpu']) {
      for (const p of G.players[side]) {
        if (p.stumble > 0) continue;
        if (dist(p, ball) < p.r + ball.r - 2 && Math.hypot(ball.vx, ball.vy) < 7.5) {
          ball.owner = p;
          p.hasBall = true;
          break outer;
        } else if (dist(p, ball) < p.r + ball.r - 2) {
          // Hard challenge: a goalkeeper parries the ball firmly away from
          // goal, an outfield player just deflects it.
          if (p.role === 'GK') {
            ball.vx = p.side === 'you' ? 6.5 : -6.5;
            ball.vy = (Math.random() - 0.5) * 5;
            ball.vz = 1.2;
            p.stumble = 10;
          } else {
            ball.vx *= -0.4;
            ball.vy = (Math.random() - 0.5) * 4;
            p.stumble = 14;
          }
        }
      }
    }
  }
}
