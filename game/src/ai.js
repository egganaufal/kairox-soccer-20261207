// Team AI for Comet Cup: teammates hold a shifting formation, the nearest
// opponent presses the carrier, keepers guard their line, and a carrier who
// dawdles passes or shoots instead of standing still.
import { BALL, FORMATION, GOAL, PITCH, PLAYER } from './config.js';
import { ballSpeed, distanceToBall, dribbleBall, kickBall, movePlayer, tryKeeperSave, trySteal } from './physics.js';
import { range } from './rng.js';

export function formationSpot(team, index, ball) {
  const spot = FORMATION[index];
  const pitchWidth = PITCH.right - PITCH.left;
  const pitchHeight = PITCH.bottom - PITCH.top;
  const attackX = team.attacksRight ? spot.x : 1 - spot.x;
  // The shape slides toward the ball so the team stays compact around play.
  const shiftX = ((ball.x - PITCH.left) / pitchWidth - 0.5) * pitchWidth * 0.3;
  const shiftY = ((ball.y - PITCH.top) / pitchHeight - 0.5) * pitchHeight * 0.25;
  return {
    x: PITCH.left + attackX * pitchWidth + shiftX * 0.5,
    y: PITCH.top + spot.y * pitchHeight + shiftY * 0.5,
  };
}

export function goalCentre(team) {
  const x = team.attacksRight ? PITCH.right : PITCH.left;
  return { x, y: (PITCH.top + PITCH.bottom) / 2 };
}

export function ownGoalCentre(team) {
  const x = team.attacksRight ? PITCH.left : PITCH.right;
  return { x, y: (PITCH.top + PITCH.bottom) / 2 };
}

function nearestTeammate(player, players, exclude) {
  let best = null;
  let bestDistance = Infinity;
  for (const other of players) {
    if (other === player || other === exclude || other.role === 'keeper') continue;
    const d = Math.hypot(other.x - player.x, other.y - player.y);
    if (d < bestDistance) {
      bestDistance = d;
      best = other;
    }
  }
  return best;
}

function bestPassTarget(carrier, players) {
  // The teammate furthest upfield who is not tightly marked.
  let best = null;
  let bestScore = -Infinity;
  const forward = carrier.team.attacksRight ? 1 : -1;
  for (const other of players) {
    if (other.team !== carrier.team || other === carrier || other.role === 'keeper') continue;
    const upfield = (other.x - carrier.x) * forward;
    const spread = Math.abs(other.y - carrier.y);
    const score = upfield * 1.2 - spread * 0.4;
    if (score > bestScore) {
      bestScore = score;
      best = other;
    }
  }
  return best;
}

function shootAtGoal(carrier, ball, rng) {
  const target = goalCentre(carrier.team);
  // Aim for a corner, away from where the keeper stands.
  const aimY = target.y + range(rng, -GOAL.mouth * 0.36, GOAL.mouth * 0.36);
  kickBall(ball, target.x, aimY, BALL.shootSpeed, BALL.shotRiseSpeed, carrier);
}

function passTo(carrier, ball, target) {
  if (!target) return;
  // Lead the receiver slightly so the pass travels to where they run.
  const leadX = target.x + target.vx * 0.25;
  const leadY = target.y + target.vy * 0.25;
  kickBall(ball, leadX, leadY, BALL.passSpeed, 0, carrier);
}

/**
 * Decide one frame for a computer-controlled outfield player. `controlled`
 * is the human's player and is never steered here.
 */
export function stepOutfieldAi(player, state, dt, rng) {
  const { ball, players } = state;
  const opponents = players.filter((p) => p.team !== player.team);
  const carrier = ball.owner;

  if (carrier === player) {
    player.hasBallTimer += dt;
    dribbleBall(ball, player);
    const goal = goalCentre(player.team);
    const distanceToGoal = Math.hypot(goal.x - player.x, goal.y - player.y);
    const nearGoal = distanceToGoal < 300;
    // Shoot when close and roughly facing goal, or pass when pressed or stale.
    const presser = opponents.reduce(
      (closest, other) => Math.min(closest, Math.hypot(other.x - player.x, other.y - player.y)),
      Infinity,
    );
    if (nearGoal && rng() < dt * 2.2) {
      shootAtGoal(player, ball, rng);
      state.audio.kick(1);
      return;
    }
    if ((presser < 55 || player.hasBallTimer > 2.2) && rng() < dt * 3) {
      const target = bestPassTarget(player, players);
      passTo(player, ball, target);
      state.audio.pass();
      return;
    }
    // Dribble upfield, steering around the nearest opponent.
    const forward = player.team.attacksRight ? 1 : -1;
    let dx = forward;
    let dy = (goal.y - player.y) / Math.max(1, distanceToGoal);
    const nearest = opponents.reduce((best, other) => {
      const d = Math.hypot(other.x - player.x, other.y - player.y);
      return d < best.d ? { d, other } : best;
    }, { d: Infinity, other: null });
    if (nearest.other && nearest.d < 70) {
      dy += (player.y - nearest.other.y) / 70;
    }
    movePlayer(player, dx, dy, dt, false);
    return;
  }

  player.hasBallTimer = 0;
  if (!carrier) {
    // Loose ball: the closest player on each side chases it, the rest hold shape.
    const mySide = players.filter((p) => p.team === player.team);
    const closest = mySide.reduce((best, other) =>
      (distanceToBall(other, ball) < distanceToBall(best, ball) ? other : best), mySide[0]);
    if (closest === player) {
      movePlayer(player, ball.x - player.x, ball.y - player.y, dt, true);
      if (distanceToBall(player, ball) < PLAYER.radius + BALL.radius + 4 && ballSpeed(ball) < 300) {
        ball.owner = player;
        ball.lastTouch = player;
      }
      return;
    }
  } else if (carrier.team !== player.team) {
    // Press: the nearest defender hunts the carrier, the rest hold shape.
    const mySide = players.filter((p) => p.team === player.team && p.role !== 'keeper');
    const closest = mySide.reduce((best, other) =>
      (Math.hypot(other.x - carrier.x, other.y - carrier.y) < Math.hypot(best.x - carrier.x, best.y - carrier.y) ? other : best), mySide[0]);
    if (closest === player) {
      movePlayer(player, carrier.x - player.x, carrier.y - player.y, dt, true);
      trySteal(player, ball, dt);
      return;
    }
  } else {
    // Our team has it: push upfield into space for a pass.
    const spot = formationSpot(player.team, player.index, ball);
    const forward = player.team.attacksRight ? 1 : -1;
    const targetX = spot.x + forward * 40;
    movePlayer(player, targetX - player.x, spot.y - player.y, dt, false);
    return;
  }

  // Hold the formation spot.
  const spot = formationSpot(player.team, player.index, ball);
  movePlayer(player, spot.x - player.x, spot.y - player.y, dt, false);
}

/** Keepers shuffle along their line tracking the ball and parry fast shots. */
export function stepKeeperAi(keeper, state, dt, rng) {
  const { ball } = state;
  if (ball.owner === keeper) {
    // A keeper who catches it clears it upfield at once.
    const target = nearestTeammate(keeper, state.players, null);
    if (target) passTo(keeper, ball, target);
    state.audio.pass();
    return;
  }
  if (tryKeeperSave(keeper, ball, rng)) {
    state.audio.kick(0.7);
    return;
  }
  const goal = ownGoalCentre(keeper.team);
  const guardX = goal.x + (keeper.team.attacksRight ? -22 : 22);
  const centreY = (PITCH.top + PITCH.bottom) / 2;
  const trackY = centreY + (ball.y - centreY) * 0.38;
  const clampedY = Math.max(centreY - GOAL.mouth / 2 - 10, Math.min(centreY + GOAL.mouth / 2 + 10, trackY));
  keeper.dive = Math.max(0, keeper.dive - dt * 2.5);
  movePlayer(keeper, guardX - keeper.x, clampedY - keeper.y, dt, false);
  // A loose ball rolling at the keeper is claimed.
  if (!ball.owner && distanceToBall(keeper, ball) < PLAYER.radius + BALL.radius + 4 && ballSpeed(ball) < 320) {
    ball.owner = keeper;
    ball.lastTouch = keeper;
  }
}
