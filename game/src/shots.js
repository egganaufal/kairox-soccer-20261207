// Screenshot scenes for Comet Cup. Each one plays the real match forward from
// a fresh kick-off with a scripted autopilot, so the frame is what the game
// itself produces and the same seed always gives the same frame.
import { PITCH } from './config.js';
import { PHASE, startMatch, stepMatch } from './match.js';
import { goalCentre } from './ai.js';

const STEP = 1 / 60;
const MAX_STEPS = 60 * 120;

/** A scripted stand-in for the keyboard, driven by the scene below. */
function scriptedInput() {
  const input = {
    moveX: 0,
    moveY: 0,
    sprint: false,
    pass: false,
    shoot: false,
    consumeActions() {
      const actions = { pass: input.pass, shoot: input.shoot, any: false, click: false, clickX: 0, clickY: 0 };
      input.pass = false;
      input.shoot = false;
      return actions;
    },
  };
  return input;
}

function step(match, input, seconds, until) {
  const steps = Math.min(MAX_STEPS, Math.round(seconds / STEP));
  for (let i = 0; i < steps; i += 1) {
    stepMatch(match, input, STEP);
    if (until && until(match)) return true;
  }
  return Boolean(until && until(match));
}

/** Drive the ball carrier toward the away goal and shoot when in range. */
function attackScript(match, input) {
  const controlled = match.controlled;
  const ball = match.ball;
  if (ball.owner !== controlled) {
    // Chase the ball.
    input.moveX = ball.x - controlled.x;
    input.moveY = ball.y - controlled.y;
    const length = Math.hypot(input.moveX, input.moveY) || 1;
    input.moveX /= length;
    input.moveY /= length;
    input.sprint = false;
    return;
  }
  const goal = goalCentre(controlled.team);
  const dx = goal.x - controlled.x;
  const dy = goal.y - controlled.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 340) {
    input.shoot = true;
    input.moveX = 0;
    input.moveY = 0;
    return;
  }
  input.moveX = dx / distance;
  input.moveY = dy / distance;
  input.sprint = true;
}

function idleInput() {
  return scriptedInput();
}

/**
 * Set `match` to the named scene and return the caption to show with it.
 * Scenes: kickoff, shot, goal, fulltime. Anything else is the title screen.
 */
export function stageShot(name, match) {
  const input = scriptedInput();
  if (name === 'kickoff') {
    startMatch(match);
    step(match, idleInput(), 1.0);
    return { caption: 'Kick-off: Crimson Comets vs Azure Arrows' };
  }

  if (name === 'shot' || name === 'goal') {
    startMatch(match);
    step(match, idleInput(), 2.3); // let the kick-off countdown finish
    let shotTaken = false;
    for (let i = 0; i < MAX_STEPS; i += 1) {
      attackScript(match, input);
      stepMatch(match, input, STEP);
      if (match.ball.owner === null && match.ball.vx > 0) shotTaken = true;
      if (name === 'shot' && shotTaken && match.ball.x > PITCH.right - 220 && match.ball.z > 10) break;
      if (name === 'goal' && match.phase === PHASE.goal) {
        // Keep playing through the other team's goals: the scene wants a
        // home goal, and the match carries on after each celebration.
        if (match.lastScorer && match.lastScorer.team === match.players[0].team) break;
      }
      if (name === 'goal' && match.phase === PHASE.fulltime) break;
    }
    if (name === 'goal' && match.phase === PHASE.goal) {
      step(match, idleInput(), 0.7);
      return { caption: `GOAL! ${match.lastScorer ? match.lastScorer.name : ''} scores` };
    }
    if (name === 'goal') {
      // The scripted shot was saved or missed: fall back to the shot frame.
      return { caption: 'Shot on goal' };
    }
    return { caption: 'Shot on goal — the ball rises toward the corner' };
  }

  if (name === 'fulltime') {
    startMatch(match);
    match.half = 2;
    match.minutesPlayed = 89.0;
    match.score = [2, 1];
    match.goals = [
      { team: 0, scorer: 'Sinta Mara', minute: 23, half: 1 },
      { team: 1, scorer: 'Omar Diaz', minute: 51, half: 2 },
      { team: 0, scorer: 'Juna Park', minute: 78, half: 2 },
    ];
    step(match, idleInput(), 5.5, (m) => m.phase === PHASE.fulltime);
    return { caption: 'Full time: Crimson Comets 2 – 1 Azure Arrows' };
  }

  return { caption: 'Comet Cup' };
}
