// Super Strikers — Mini Soccer Cup: entry point.
// One clear job: wire the canvas, the input and the game loop together, then
// run the 60 fps frame loop. All gameplay lives in game.js, all drawing in
// render.js, all sound in audio.js.

import { GOAL_CY } from './config.js';
import { G } from './state.js';
import { initInput, mouse } from './input.js';
import { placeFormation, startMatch, updateGoal, updatePlay } from './game.js';
import { drawScene } from './render.js';
import { oppGoalX } from './physics.js';
import { shootBall } from './physics.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
if (!ctx) document.getElementById('fallback').style.display = 'block';

initInput(canvas, {
  onStartMatch: () => startMatch(),
  onTogglePause: () => {
    if (G.state === 'play') {
      G.pausedFrom = 'play';
      G.state = 'paused';
    } else if (G.state === 'paused') {
      G.state = G.pausedFrom;
    }
  },
});

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  // Screen shake decay.
  if (G.shake > 0) G.shake *= 0.88;
  if (G.shake < 0.3) G.shake = 0;
  if (G.flash > 0) G.flash = Math.max(0, G.flash - dt * 1.4);

  ctx.save();
  if (G.shake > 0) ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);

  // Idle animation time always advances on the menu.
  if (G.state === 'menu') G.elapsed += dt;
  if (G.state === 'play') updatePlay(dt);
  else if (G.state === 'goal') updateGoal(dt);

  drawScene(ctx, mouse, { startMatch });

  ctx.restore();
  requestAnimationFrame(frame);
}

// Init: menu formation so the field looks alive behind the title.
placeFormation('you');
requestAnimationFrame(frame);

// ---------- debug / automation hooks (harmless, used by the test script) ----------
window.__game = {
  get state() {
    return G.state;
  },
  get score() {
    return { ...G.score };
  },
  get clock() {
    return G.clock;
  },
  setClock(s) {
    G.clock = s;
  },
  start() {
    if (G.state === 'menu' || G.state === 'fulltime') startMatch();
  },
  placeBall(x, y) {
    G.ball.x = x;
    G.ball.y = y;
    G.ball.vx = 0;
    G.ball.vy = 0;
    G.ball.z = 0;
    G.ball.owner = null;
  },
  shootNow() {
    const me = G.players.you[G.activeIdx];
    shootBall(me, { x: oppGoalX('you'), y: GOAL_CY });
  },
  shootAt(x, y) {
    const me = G.players.you[G.activeIdx];
    shootBall(me, { x, y });
  },
  teleportMe(x, y) {
    const me = G.players.you[G.activeIdx];
    me.x = x;
    me.y = y;
  },
  get me() {
    const me = G.players.you[G.activeIdx];
    return { x: me.x, y: me.y };
  },
  get ball() {
    return { x: G.ball.x, y: G.ball.y };
  },
};
