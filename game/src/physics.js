// Ball and player physics for Comet Cup: rolling friction, wall bounces, goal
// mouths, shots that rise off the turf, tackles and keeper parries.
import { BALL, GOAL, PITCH, PLAYER } from './config.js';

export function createBall() {
  return {
    x: (PITCH.left + PITCH.right) / 2,
    y: (PITCH.top + PITCH.bottom) / 2,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    owner: null, // the player dribbling it, or null while it travels free
    lastTouch: null,
    trail: [],
  };
}

export function resetBall(ball, x, y) {
  ball.x = x;
  ball.y = y;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  ball.owner = null;
  ball.lastTouch = null;
  ball.trail.length = 0;
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

export function kickBall(ball, targetX, targetY, speed, rise, kicker) {
  const dx = targetX - ball.x;
  const dy = targetY - ball.y;
  const length = Math.hypot(dx, dy) || 1;
  const capped = Math.min(speed, BALL.maxSpeed);
  ball.vx = (dx / length) * capped;
  ball.vy = (dy / length) * capped;
  ball.vz = rise;
  ball.owner = null;
  ball.lastTouch = kicker;
}

function clampBallToPitch(ball) {
  const centreY = (PITCH.top + PITCH.bottom) / 2;
  const halfMouth = GOAL.mouth / 2;
  // Crossing a goal line inside the mouth is a goal, handled by the match;
  // outside the mouth the ball bounces off the goal line like a wall.
  if (ball.x - BALL.radius < PITCH.left) {
    if (Math.abs(ball.y - centreY) < halfMouth) return 'goal-left';
    ball.x = PITCH.left + BALL.radius;
    ball.vx = Math.abs(ball.vx) * 0.55;
  }
  if (ball.x + BALL.radius > PITCH.right) {
    if (Math.abs(ball.y - centreY) < halfMouth) return 'goal-right';
    ball.x = PITCH.right - BALL.radius;
    ball.vx = -Math.abs(ball.vx) * 0.55;
  }
  if (ball.y - BALL.radius < PITCH.top) {
    ball.y = PITCH.top + BALL.radius;
    ball.vy = Math.abs(ball.vy) * 0.55;
  }
  if (ball.y + BALL.radius > PITCH.bottom) {
    ball.y = PITCH.bottom - BALL.radius;
    ball.vy = -Math.abs(ball.vy) * 0.55;
  }
  return null;
}

/**
 * Step the free ball one frame. Returns 'goal-left' or 'goal-right' when it
 * crosses a goal line inside the mouth, 'bounce' when it hit a wall, else null.
 */
export function stepBall(ball, dt) {
  if (ball.owner) return null;
  const damping = Math.exp(-BALL.frictionPerSecond * dt);
  ball.vx *= damping;
  ball.vy *= damping;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  if (ball.z > 0 || ball.vz !== 0) {
    ball.z += ball.vz * dt;
    ball.vz -= BALL.gravityPerSecond * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }
  if (ballSpeed(ball) < 8) {
    ball.vx = 0;
    ball.vy = 0;
  }
  const speed = ballSpeed(ball);
  ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
  if (ball.trail.length > 14) ball.trail.shift();
  if (speed < 60) ball.trail.length = 0;
  const goal = clampBallToPitch(ball);
  if (goal) return goal;
  // A wall bounce is audible only when the ball arrived with real pace.
  if ((ball.x - BALL.radius <= PITCH.left + 0.5 && ball.vx > 0) || (ball.x + BALL.radius >= PITCH.right - 0.5 && ball.vx < 0)) return 'bounce';
  if ((ball.y - BALL.radius <= PITCH.top + 0.5 && ball.vy > 0) || (ball.y + BALL.radius >= PITCH.bottom - 0.5 && ball.vy < 0)) return 'bounce';
  return null;
}

export function createPlayer(team, spec, index) {
  return {
    team,
    index,
    name: spec.name,
    number: spec.number,
    role: spec.role,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    faceX: team.attacksRight ? 1 : -1,
    faceY: 0,
    stamina: PLAYER.staminaMax,
    sprinting: false,
    stealTimer: 0,
    hasBallTimer: 0,
    dive: 0, // keeper dive animation, 0..1
    diveDirection: 0,
  };
}

export function placePlayer(player, x, y) {
  player.x = x;
  player.y = y;
  player.vx = 0;
  player.vy = 0;
  player.stamina = PLAYER.staminaMax;
  player.stealTimer = 0;
  player.hasBallTimer = 0;
  player.dive = 0;
}

export function movePlayer(player, dx, dy, dt, sprint) {
  const length = Math.hypot(dx, dy);
  if (length < 0.01) {
    player.vx = 0;
    player.vy = 0;
    player.sprinting = false;
    player.stamina = Math.min(PLAYER.staminaMax, player.stamina + PLAYER.staminaRegenPerSecond * dt);
    return;
  }
  const wantSprint = sprint && player.stamina > 1;
  const speed = wantSprint ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
  player.vx = (dx / length) * speed;
  player.vy = (dy / length) * speed;
  player.faceX = dx / length;
  player.faceY = dy / length;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.sprinting = wantSprint;
  if (wantSprint) {
    player.stamina = Math.max(0, player.stamina - PLAYER.sprintDrainPerSecond * dt);
  } else {
    player.stamina = Math.min(PLAYER.staminaMax, player.stamina + PLAYER.staminaRegenPerSecond * 0.5 * dt);
  }
  player.x = Math.max(PITCH.left + PLAYER.radius, Math.min(PITCH.right - PLAYER.radius, player.x));
  player.y = Math.max(PITCH.top + PLAYER.radius, Math.min(PITCH.bottom - PLAYER.radius, player.y));
}

export function distanceToBall(player, ball) {
  return Math.hypot(player.x - ball.x, player.y - ball.y);
}

/** Keep a dribbled ball glued just ahead of its owner's feet. */
export function dribbleBall(ball, owner) {
  ball.x = owner.x + owner.faceX * PLAYER.dribbleDistance;
  ball.y = owner.y + owner.faceY * PLAYER.dribbleDistance;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
}

/**
 * A defender standing on the carrier steals the ball after a short press.
 * Returns true when the steal happened.
 */
export function trySteal(defender, ball, dt) {
  if (!ball.owner || ball.owner.team === defender.team) return false;
  if (distanceToBall(defender, ball) > PLAYER.radius + BALL.radius + 6) {
    defender.stealTimer = 0;
    return false;
  }
  defender.stealTimer += dt;
  if (defender.stealTimer < PLAYER.stealCooldownSeconds) return false;
  defender.stealTimer = 0;
  ball.owner = defender;
  ball.lastTouch = defender;
  defender.hasBallTimer = 0;
  return true;
}

/**
 * The keeper parries a fast ball heading for goal when it comes in reach.
 * Returns true when the parry happened.
 */
export function tryKeeperSave(keeper, ball, rng) {
  if (ball.owner) return false;
  if (ball.z > 60) return false; // a rising shot sails over a diving keeper
  const goalX = keeper.team.attacksRight ? PITCH.left : PITCH.right;
  const headingForGoal =
    (goalX === PITCH.left && ball.vx < -120) || (goalX === PITCH.right && ball.vx > 120);
  if (!headingForGoal) return false;
  if (Math.abs(ball.x - keeper.x) > 70) return false;
  if (Math.abs(ball.y - keeper.y) > PLAYER.radius + 18) return false;
  keeper.dive = 1;
  keeper.diveDirection = Math.sign(ball.y - keeper.y) || 1;
  const outX = keeper.team.attacksRight ? 1 : -1;
  ball.vx = outX * (320 + Math.abs(ball.vx) * 0.25);
  ball.vy = (ball.y - keeper.y) * 6 + (rng() - 0.5) * 160;
  ball.vz = 120;
  ball.lastTouch = keeper;
  return true;
}
