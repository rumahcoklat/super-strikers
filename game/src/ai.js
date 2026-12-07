// Super Strikers — Mini Soccer Cup: the CPU brain.
// One clear job: decide where every non-player-controlled footballer runs and
// when they shoot, pass or clear. Goalkeepers track the ball, make saves and
// punt clearances; outfield players dribble upfield, shoot in range, pass
// when pressed, chase when defending and hold formation otherwise.

import { GOAL_CY, PITCH } from './config.js';
import { G } from './state.js';
import { clamp, dist } from './util.js';
import { oppGoalX, ownGoalX, passBall, puntBall, shootBall, teamHasBall } from './physics.js';

export function nearestToBall(team) {
  let best = 0;
  let bd = 1e9;
  for (let i = 0; i < team.length; i++) {
    const d = dist(team[i], G.ball);
    if (d < bd) {
      bd = d;
      best = i;
    }
  }
  return best;
}

function movePlayer(p, tx, ty, speed) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) {
    p.vx *= 0.8;
    p.vy *= 0.8;
    return;
  }
  p.vx = (dx / d) * speed;
  p.vy = (dy / d) * speed;
}

export function aiThink(p) {
  const team = G.players[p.side];
  const myGoal = { x: ownGoalX(p.side), y: GOAL_CY };
  const theirGoal = { x: oppGoalX(p.side), y: GOAL_CY };
  const dBall = dist(p, G.ball);
  const iAmNearest = nearestToBall(team) === team.indexOf(p);
  const iAmGK = p.role === 'GK';

  // --- goalkeeper ---
  if (iAmGK) {
    // Holding the ball? Punt it upfield after a short hold — never stall play.
    if (G.ball.owner === p) {
      p.possT = (p.possT || 0) + 1;
      if (p.possT > 40) {
        p.possT = 0;
        puntBall(p);
        return;
      }
      p.vx *= 0.8;
      p.vy *= 0.8;
      return;
    }
    p.possT = 0;
    const ballNear = G.ball.x > (p.side === 'you' ? PITCH.x + 260 : PITCH.x + PITCH.w - 260);
    let gx = myGoal.x + (p.side === 'you' ? 26 : -26);
    let gy = clamp(G.ball.y, GOAL_CY - 62, GOAL_CY + 62);
    if (ballNear && dBall < 130) {
      gx = G.ball.x;
      gy = G.ball.y;
    }
    movePlayer(p, gx, gy, 3.0);
    return;
  }

  // --- with the ball: dribble upfield, shoot in range, pass when pressured ---
  if (G.ball.owner === p) {
    const dGoal = Math.hypot(theirGoal.x - p.x, theirGoal.y - p.y);
    const opp = G.players[p.side === 'you' ? 'cpu' : 'you'];
    let press = 1e9;
    for (const o of opp) press = Math.min(press, dist(o, p));
    if (dGoal < 300 && p.kickCd <= 0) {
      shootBall(p, theirGoal);
      return;
    }
    if (press < 55 && Math.random() < 0.05 && p.kickCd <= 0) {
      passBall(p);
      return;
    }
    // Dribble toward goal, veering away from the nearest defender.
    const tx = theirGoal.x + (p.side === 'you' ? -40 : 40);
    let ty = theirGoal.y + Math.sin(G.elapsed * 0.7 + p.num) * 90;
    const near = opp.reduce((a, b) => (dist(a, p) < dist(b, p) ? a : b));
    if (dist(near, p) < 70) ty += p.y < near.y ? -70 : 70;
    movePlayer(
      p,
      clamp(tx, PITCH.x + 20, PITCH.x + PITCH.w - 20),
      clamp(ty, PITCH.y + 24, PITCH.y + PITCH.h - 24),
      2.7,
    );
    return;
  }

  // --- off the ball ---
  const anchorX = PITCH.x + (p.side === 'you' ? p.fx : 1 - p.fx) * PITCH.w;
  const anchorY = PITCH.y + p.fy * PITCH.h;
  if (iAmNearest && teamHasBall(p.side === 'you' ? 'cpu' : 'you')) {
    // Chase the ball carrier.
    movePlayer(p, G.ball.x, G.ball.y, 3.1);
  } else if (iAmNearest && !teamHasBall(p.side)) {
    movePlayer(p, G.ball.x, G.ball.y, 2.9);
  } else {
    // Hold formation, shifting toward the ball.
    const shiftX = (G.ball.x - (PITCH.x + PITCH.w / 2)) * 0.25;
    const shiftY = (G.ball.y - (PITCH.y + PITCH.h / 2)) * 0.18;
    movePlayer(
      p,
      clamp(anchorX + shiftX, PITCH.x + 16, PITCH.x + PITCH.w - 16),
      clamp(anchorY + shiftY, PITCH.y + 16, PITCH.y + PITCH.h - 16),
      2.4,
    );
  }
}
