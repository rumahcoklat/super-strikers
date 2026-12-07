// Super Strikers — Mini Soccer Cup: field geometry, teams and match constants.
// One clear job: every number that defines the pitch, the teams and the match.

export const W = 1280;
export const H = 720;

// Green playing area (the stadium shell and stands sit around it).
export const PITCH = { x: 90, y: 108, w: 1100, h: 552 };
export const GOAL_H = 150; // goal mouth height
export const GOAL_DEPTH = 34; // how far the net sticks out past the line
export const GOAL_CY = PITCH.y + PITCH.h / 2; // goal mouth centre line

export const MATCH_LEN = 120; // match length in seconds

// Team kits. You are the Blues and attack to the right; the CPU Reds attack left.
export const TEAMS = {
  you: {
    name: 'BLUES', short: 'YOU',
    color: '#2563eb', dark: '#1e40af', light: '#60a5fa',
    sock: '#ffffff', num: '#ffffff',
  },
  cpu: {
    name: 'REDS', short: 'CPU',
    color: '#dc2626', dark: '#991b1b', light: '#f87171',
    sock: '#ffffff', num: '#ffffff',
  },
};

// Formation anchors as fractions of the pitch (x measured from the team's own
// goal, 0..1; y 0..1). Index 0 is the goalkeeper.
export const FORM = [
  { x: 0.05, y: 0.50, role: 'GK' },
  { x: 0.22, y: 0.22, role: 'DEF' },
  { x: 0.22, y: 0.78, role: 'DEF' },
  { x: 0.45, y: 0.38, role: 'MID' },
  { x: 0.45, y: 0.62, role: 'MID' },
  { x: 0.66, y: 0.50, role: 'FWD' },
];
