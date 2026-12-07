// Super Strikers — Mini Soccer Cup: keyboard and mouse input.
// One clear job: track which keys are held and where the mouse is, and fire
// the match-level transitions (start / pause / mute) the moment a key is
// pressed, so short taps never get lost between frames.

import { G } from './state.js';
import { W, H } from './config.js';

// Held-key flags the gameplay loop reads every frame.
export const keys = {};

// Mouse position in canvas pixels, plus the click the loop consumes once.
export const mouse = { x: 0, y: 0, down: false, clicked: false, cx: 0, cy: 0 };

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};

let canvas = null;

// actions: { onStartMatch(), onTogglePause() } — supplied by main.js so this
// module never imports the game loop (no import cycle).
export function initInput(canvasEl, actions) {
  canvas = canvasEl;

  addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    keys[e.code] = true;
    if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = true;
    if (e.code === 'Space' || e.code === 'KeyX') keys.shoot = true;
    if (e.code === 'KeyZ' || e.code === 'KeyK') keys.pass = true;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') keys.sprint = true;
    if (e.code === 'KeyC' || e.code === 'Tab') keys.switchP = true;
    if (e.code === 'Enter') keys.enter = true;
    if (e.code === 'KeyR') keys.restart = true;
    if (e.code === 'KeyP' || e.code === 'Escape') keys.pause = true;
    if (e.code === 'KeyM') G.muted = !G.muted;
    // State transitions happen immediately (robust even for short key taps).
    if (e.code === 'Enter' && (G.state === 'menu' || G.state === 'fulltime')) actions.onStartMatch();
    if (e.code === 'KeyR' && G.state === 'fulltime') actions.onStartMatch();
    if ((e.code === 'KeyP' || e.code === 'Escape') && G.state === 'play') actions.onTogglePause();
    else if ((e.code === 'KeyP' || e.code === 'Escape') && G.state === 'paused') actions.onTogglePause();
  });

  addEventListener('keyup', (e) => {
    keys[e.code] = false;
    if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = false;
    if (e.code === 'Space' || e.code === 'KeyX') keys.shoot = false;
    if (e.code === 'KeyZ' || e.code === 'KeyK') keys.pass = false;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') keys.sprint = false;
    if (e.code === 'KeyC' || e.code === 'Tab') keys.switchP = false;
    if (e.code === 'Enter') keys.enter = false;
    if (e.code === 'KeyR') keys.restart = false;
    if (e.code === 'KeyP' || e.code === 'Escape') keys.pause = false;
  });

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (W / r.width);
    mouse.y = (e.clientY - r.top) * (H / r.height);
  });

  canvas.addEventListener('mousedown', (e) => {
    mouse.down = true;
    mouse.clicked = true;
    const r = canvas.getBoundingClientRect();
    mouse.cx = (e.clientX - r.left) * (W / r.width);
    mouse.cy = (e.clientY - r.top) * (H / r.height);
  });

  addEventListener('mouseup', () => {
    mouse.down = false;
  });
}
