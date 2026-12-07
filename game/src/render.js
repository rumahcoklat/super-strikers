// Super Strikers — Mini Soccer Cup: everything drawn on the canvas.
// One clear job: turn the game state into pixels — the floodlit stadium and
// animated crowd, the striped pitch with full line markings, goals with net
// mesh, players, the ball, the HUD, confetti, and the menu / goal /
// full-time / paused screens. It never changes game state except consuming
// a button click (menu and full-time buttons call actions.startMatch).

import { GOAL_CY, GOAL_DEPTH, GOAL_H, H, PITCH, TEAMS, W } from './config.js';
import { G, crowd } from './state.js';
import { clamp, fmtTime } from './util.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx) {
  // Stadium shell.
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0d2b1a');
  g.addColorStop(0.5, '#123524');
  g.addColorStop(1, '#0a2013');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Floodlight glow in the top corners.
  ctx.save();
  ctx.globalAlpha = 0.1;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(60, 30, 260, 90, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(W - 60, 30, 260, 90, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Stands: dark tiers + crowd dots (the crowd jumps when a goal is scored).
  ctx.fillStyle = '#1a2e22';
  ctx.fillRect(16, 4, W - 32, 66);
  ctx.fillStyle = '#1a2e22';
  ctx.fillRect(16, H - 70, W - 32, 66);
  ctx.fillStyle = '#0f1f16';
  ctx.fillRect(16, 70, W - 32, 6);
  ctx.fillRect(16, H - 76, W - 32, 6);
  const wave = G.state === 'goal' ? 1 : 0;
  for (const c of crowd) {
    const jump = wave
      ? Math.abs(Math.sin(G.elapsed * 6 + c.x * 0.02)) * 6
      : Math.sin(G.elapsed * 1.2 + c.ph) * 1.2;
    ctx.fillStyle = c.c;
    ctx.fillRect(c.x, c.y - jump, c.s, c.s);
  }

  // Ad boards around the pitch (flanking the central scoreboard).
  const ads = ['SUPER STRIKERS', 'MAKE.FUN', 'SUPER STRIKERS', 'MAKE.FUN'];
  const adX = [140, 320, 960, 1140];
  ctx.font = 'bold 15px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < ads.length; i++) {
    const x = adX[i];
    ctx.fillStyle = i % 2 ? '#f8fafc' : '#fbbf24';
    ctx.fillRect(x - 82, 76, 164, 24);
    ctx.fillStyle = i % 2 ? '#0f172a' : '#7c2d12';
    ctx.fillText(ads[i], x, 89);
  }
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(PITCH.x - 8, PITCH.y + PITCH.h + 4, 60, 20);
  ctx.fillRect(PITCH.x + PITCH.w - 52, PITCH.y + PITCH.h + 4, 60, 20);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 11px Arial';
  ctx.fillText('BLUES', PITCH.x + 22, PITCH.y + PITCH.h + 14);
  ctx.fillText('REDS', PITCH.x + PITCH.w - 22, PITCH.y + PITCH.h + 14);
}

function drawPitch(ctx) {
  // Mowed stripes.
  const stripes = 10;
  const sw = PITCH.w / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? '#2f9e44' : '#2a8f3d';
    ctx.fillRect(PITCH.x + i * sw, PITCH.y, sw + 1, PITCH.h);
  }
  // Subtle vignette.
  const vg = ctx.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 800);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = vg;
  ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);

  // Lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes.
  ctx.strokeRect(PITCH.x, GOAL_CY - 120, 130, 240);
  ctx.strokeRect(PITCH.x + PITCH.w - 130, GOAL_CY - 120, 130, 240);
  ctx.strokeRect(PITCH.x, GOAL_CY - 70, 52, 140);
  ctx.strokeRect(PITCH.x + PITCH.w - 52, GOAL_CY - 70, 52, 140);
  // Penalty spots.
  ctx.beginPath();
  ctx.arc(PITCH.x + 92, GOAL_CY, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w - 92, GOAL_CY, 3.5, 0, Math.PI * 2);
  ctx.fill();
  // Corner arcs.
  ctx.lineWidth = 2.5;
  for (const [cx, cy, a0] of [
    [PITCH.x, PITCH.y, 0],
    [PITCH.x + PITCH.w, PITCH.y, Math.PI / 2],
    [PITCH.x + PITCH.w, PITCH.y + PITCH.h, Math.PI],
    [PITCH.x, PITCH.y + PITCH.h, -Math.PI / 2],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 14, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  for (const side of ['left', 'right']) {
    const gx = side === 'left' ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 'left' ? -1 : 1;
    // Net box.
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(Math.min(gx, gx + dir * GOAL_DEPTH), GOAL_CY - GOAL_H / 2, GOAL_DEPTH, GOAL_H);
    // Net mesh.
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 6; i++) {
      const y = GOAL_CY - GOAL_H / 2 + (i * GOAL_H) / 6;
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx + dir * GOAL_DEPTH, y - 6);
      ctx.stroke();
    }
    for (let i = 0; i <= 3; i++) {
      const x = gx + (dir * i * GOAL_DEPTH) / 3;
      ctx.beginPath();
      ctx.moveTo(x, GOAL_CY - GOAL_H / 2);
      ctx.lineTo(x, GOAL_CY + GOAL_H / 2);
      ctx.stroke();
    }
    // Posts + crossbar.
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(gx, GOAL_CY - GOAL_H / 2);
    ctx.lineTo(gx, GOAL_CY + GOAL_H / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(gx, GOAL_CY - GOAL_H / 2);
    ctx.lineTo(gx + dir * GOAL_DEPTH, GOAL_CY - GOAL_H / 2 - 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(gx, GOAL_CY + GOAL_H / 2);
    ctx.lineTo(gx + dir * GOAL_DEPTH, GOAL_CY + GOAL_H / 2 + 6);
    ctx.stroke();
  }
}

function drawPlayer(ctx, p) {
  const t = TEAMS[p.side];
  const isActive = G.state === 'play' && p.side === 'you' && G.players.you[G.activeIdx] === p;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + p.r * 0.85, p.r * 0.95, p.r * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Active-player ring + direction arrow.
  if (isActive) {
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + 6 + Math.sin(G.elapsed * 6) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - p.r - 16);
    ctx.lineTo(p.x - 6, p.y - p.r - 6);
    ctx.lineTo(p.x + 6, p.y - p.r - 6);
    ctx.closePath();
    ctx.fill();
  }
  // Body (jersey).
  ctx.fillStyle = t.color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = t.dark;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Jersey stripe.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r - 4, -0.4, 0.4);
  ctx.stroke();
  // Number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(p.num, p.x, p.y + 0.5);
  // Goalkeeper gloves dot.
  if (p.role === 'GK') {
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(p.x - 7, p.y - 7, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p.x + 7, p.y - 7, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  if (p.stumble > 0) {
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 14px Arial';
    ctx.fillText('✦', p.x, p.y - p.r - 22);
  }
}

function drawBall(ctx) {
  const ball = G.ball;
  // Shadow (on the ground even when the ball is in the air).
  const shScale = 1 - clamp(ball.z / 60, 0, 0.55);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + ball.r * 0.8, ball.r * shScale, ball.r * 0.45 * shScale, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = ball.y - ball.z * 2.2;
  // Ball body.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, by, ball.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Rotating pentagon patches.
  ctx.fillStyle = '#111827';
  for (let i = 0; i < 3; i++) {
    const a = ball.spin + (i * Math.PI * 2) / 3;
    const px = ball.x + Math.cos(a) * 4.5;
    const py = by + Math.sin(a) * 4.5;
    ctx.beginPath();
    ctx.arc(px, py, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(ball.x, by, 2.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawHUD(ctx) {
  const cx = W / 2;
  // Scoreboard (score + clock in one panel).
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = '#0f172a';
  rr(ctx, cx - 230, 8, 460, 78, 12);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  rr(ctx, cx - 230, 8, 460, 78, 12);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 17px Arial';
  ctx.fillStyle = TEAMS.you.light;
  ctx.fillText('BLUES', cx - 158, 30);
  ctx.fillStyle = TEAMS.cpu.light;
  ctx.fillText('REDS', cx + 158, 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px Arial';
  ctx.fillText(G.score.you + '  –  ' + G.score.cpu, cx, 31);
  // Clock inside the panel (red under 15 seconds).
  ctx.fillStyle = G.clock <= 15 ? '#f87171' : '#fde047';
  ctx.font = 'bold 18px Arial';
  ctx.fillText(fmtTime(G.clock), cx, 66);
  // Team colour chips.
  ctx.fillStyle = TEAMS.you.color;
  ctx.fillRect(cx - 230, 8, 8, 78);
  ctx.fillStyle = TEAMS.cpu.color;
  ctx.fillRect(cx + 222, 8, 8, 78);
  // Orientation hint.
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '12px Arial';
  ctx.textAlign = 'right';
  ctx.fillText(G.state === 'play' ? 'YOU are BLUE — attack →' : '', W - 18, 20);
  // Controls hint bar.
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(0, H - 24, W, 24);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '13px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(
    'WASD / Arrows — move   •   SPACE — shoot   •   Z — pass   •   SHIFT — sprint   •   C — switch   •   CLICK — kick toward mouse   •   P — pause   •   M — sound',
    cx,
    H - 12,
  );
}

function drawConfetti(ctx) {
  for (const c of G.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.r);
    ctx.fillStyle = c.c;
    ctx.fillRect(-c.s / 2, -c.s / 4, c.s, c.s / 2);
    ctx.restore();
  }
}

function drawCenterText(ctx, main, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = color || '#ffffff';
  ctx.font = 'bold 84px Arial';
  ctx.fillText(main, W / 2, H / 2 - 30);
  if (sub) {
    ctx.font = 'bold 26px Arial';
    ctx.fillStyle = '#fde047';
    ctx.fillText(sub, W / 2, H / 2 + 40);
  }
  ctx.restore();
}

/* ---------- screens ---------- */

function drawMenu(ctx, mouse, actions) {
  // Dim the field behind.
  ctx.fillStyle = 'rgba(4,20,10,0.62)';
  ctx.fillRect(0, 0, W, H);
  // Bouncing ball logo.
  const by = 168 + Math.abs(Math.sin(G.elapsed * 2.2)) * -26;
  ctx.save();
  ctx.translate(W / 2, by);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5 + G.elapsed * 0.8;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 21, Math.sin(a) * 21, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Title.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.save();
  ctx.shadowColor = '#fbbf24';
  ctx.shadowBlur = 26;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 92px Arial';
  ctx.fillText('SUPER STRIKERS', W / 2, 300);
  ctx.restore();
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 30px Arial';
  ctx.fillText('★ MINI SOCCER CUP ★', W / 2, 356);
  // Kick-off button.
  const bx = W / 2 - 190;
  const byy = 408;
  const bw = 380;
  const bh = 62;
  const hover = mouse.x > bx && mouse.x < bx + bw && mouse.y > byy && mouse.y < byy + bh;
  ctx.fillStyle = hover ? '#fde047' : '#fbbf24';
  rr(ctx, bx, byy, bw, bh, 14);
  ctx.fill();
  ctx.fillStyle = '#451a03';
  ctx.font = 'bold 26px Arial';
  ctx.fillText('▶  KICK OFF', W / 2, byy + 32);
  if (mouse.clicked) {
    mouse.clicked = false;
    if (hover) actions.startMatch();
  }
  // Controls card.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  rr(ctx, W / 2 - 320, 500, 640, 132, 14);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px Arial';
  ctx.fillText('HOW TO PLAY', W / 2, 524);
  ctx.font = '15px Arial';
  ctx.fillStyle = '#d1fae5';
  ctx.fillText('Move with WASD or Arrow Keys  •  SPACE shoot  •  Z pass  •  SHIFT sprint', W / 2, 552);
  ctx.fillText('CLICK the pitch to kick the ball toward your mouse  •  C switch player', W / 2, 576);
  ctx.fillText('2-minute match — most goals wins. You are BLUE, attacking →', W / 2, 600);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 15px Arial';
  ctx.fillText('or press ENTER to start', W / 2, 652);
}

function drawGoalBanner(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, 0, W, H);
  const pop = 1 + Math.sin(Math.min(G.goalTimer, 0.4) * 8) * 0.04;
  ctx.save();
  ctx.translate(W / 2, H / 2 - 20);
  ctx.scale(pop, pop);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 24;
  ctx.fillStyle = G.goalScorer === 'you' ? '#60a5fa' : '#f87171';
  ctx.font = 'bold 96px Arial';
  ctx.fillText('GOAL!', 0, 0);
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(G.lastGoalMsg, W / 2, H / 2 + 62);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 44px Arial';
  ctx.fillText('BLUES ' + G.score.you + '  –  ' + G.score.cpu + ' REDS', W / 2, H / 2 + 116);
}

function drawFullTime(ctx, mouse, actions) {
  ctx.fillStyle = 'rgba(4,20,10,0.72)';
  ctx.fillRect(0, 0, W, H);
  const win = G.score.you > G.score.cpu;
  const draw = G.score.you === G.score.cpu;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = win ? '#fde047' : draw ? '#ffffff' : '#f87171';
  ctx.font = 'bold 78px Arial';
  ctx.fillText(win ? '🏆 YOU WIN!' : draw ? '🤝 DRAW!' : 'REDS WIN', W / 2, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px Arial';
  ctx.fillText('BLUES ' + G.score.you + '  –  ' + G.score.cpu + ' REDS', W / 2, 280);
  // Stats card.
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  rr(ctx, W / 2 - 260, 330, 520, 150, 14);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px Arial';
  ctx.fillText('MATCH STATS', W / 2, 356);
  ctx.font = '17px Arial';
  ctx.fillStyle = '#d1fae5';
  const possT = G.stats.possYou + G.stats.possCpu || 1;
  const possYou = Math.round((G.stats.possYou / possT) * 100);
  ctx.fillText('Shots:  BLUES ' + G.stats.shotsYou + '  —  REDS ' + G.stats.shotsCpu, W / 2, 390);
  ctx.fillText('Possession:  BLUES ' + possYou + '%  —  REDS ' + (100 - possYou) + '%', W / 2, 420);
  ctx.fillText('Match length: 2:00  •  Goals: ' + (G.score.you + G.score.cpu), W / 2, 450);
  // Restart button.
  const bx = W / 2 - 170;
  const byy = 512;
  const bw = 340;
  const bh = 60;
  const hover = mouse.x > bx && mouse.x < bx + bw && mouse.y > byy && mouse.y < byy + bh;
  ctx.fillStyle = hover ? '#fde047' : '#fbbf24';
  rr(ctx, bx, byy, bw, bh, 14);
  ctx.fill();
  ctx.fillStyle = '#451a03';
  ctx.font = 'bold 24px Arial';
  ctx.fillText('↻  PLAY AGAIN', W / 2, byy + 31);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 15px Arial';
  ctx.fillText('or press R', W / 2, 606);
  if (mouse.clicked && hover) {
    mouse.clicked = false;
    actions.startMatch();
  }
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 0, W, H);
  drawCenterText(ctx, 'PAUSED', 'Press P or ESC to resume', '#ffffff');
}

// Draw one frame: the stadium, the match, then the overlay for the current
// screen. actions = { startMatch } for the menu / full-time buttons.
export function drawScene(ctx, mouse, actions) {
  drawBackground(ctx);
  drawPitch(ctx);
  drawGoals(ctx);
  // Sort players by y for a slight depth feel.
  const all = [...G.players.you, ...G.players.cpu].sort((a, b) => a.y - b.y);
  for (const p of all) drawPlayer(ctx, p);
  drawBall(ctx);
  drawConfetti(ctx);
  drawHUD(ctx);

  if (G.state === 'menu') drawMenu(ctx, mouse, actions);
  else if (G.state === 'goal') drawGoalBanner(ctx);
  else if (G.state === 'fulltime') drawFullTime(ctx, mouse, actions);
  else if (G.state === 'paused') drawPaused(ctx);

  // Goal flash.
  if (G.flash > 0) {
    ctx.fillStyle = 'rgba(255,255,255,' + G.flash * 0.25 + ')';
    ctx.fillRect(0, 0, W, H);
  }
}
