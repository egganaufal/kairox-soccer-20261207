// Match flow for Comet Cup: title, kickoff, play, goal, half time and full
// time. It owns the score, the clock, the squads and who the human controls.
import { BALL, MATCH, PITCH, PLAYER, TEAMS } from './config.js';
import { createBall, createPlayer, distanceToBall, dribbleBall, kickBall, movePlayer, placePlayer, resetBall, stepBall } from './physics.js';
import { goalCentre as aiGoalCentre, stepKeeperAi, stepOutfieldAi } from './ai.js';
import { createRng } from './rng.js';

export const PHASE = {
  title: 'title',
  kickoff: 'kickoff',
  play: 'play',
  goal: 'goal',
  halftime: 'halftime',
  fulltime: 'fulltime',
};

export function createMatch(audio, seed) {
  const rng = createRng(seed ?? 20261207);
  const players = [];
  for (const team of TEAMS) {
    for (let i = 0; i < team.players.length; i += 1) {
      players.push(createPlayer(team, team.players[i], i));
    }
  }
  const match = {
    audio,
    rng,
    players,
    ball: createBall(),
    phase: PHASE.title,
    phaseTime: 0,
    half: 1,
    minutesPlayed: 0,
    score: [0, 0],
    goals: [],
    controlled: null,
    kickoffTeam: 0,
    lastScorer: null,
    crowdExcitement: 0.25,
    banner: null,
    bannerTime: 0,
    muted: false,
    titleTime: 0,
  };
  resetPositions(match, 0);
  match.controlled = players.find((p) => p.team === TEAMS[0] && p.role === 'forward');
  return match;
}

function formationPosition(team, index, attackingRight) {
  const spots = [
    { x: 0.06, y: 0.5 },
    { x: 0.28, y: 0.24 },
    { x: 0.28, y: 0.76 },
    { x: 0.58, y: 0.32 },
    { x: 0.58, y: 0.68 },
  ];
  const spot = spots[index];
  const xFraction = attackingRight ? spot.x : 1 - spot.x;
  return {
    x: PITCH.left + xFraction * (PITCH.right - PITCH.left),
    y: PITCH.top + spot.y * (PITCH.bottom - PITCH.top),
  };
}

export function resetPositions(match, kickoffTeam) {
  const centreX = (PITCH.left + PITCH.right) / 2;
  const centreY = (PITCH.top + PITCH.bottom) / 2;
  for (const player of match.players) {
    const attackingRight = player.team.attacksRight;
    // The kicking-off team's forwards start beside the ball at the centre spot.
    if (player.team.id === kickoffTeam && player.role === 'forward') {
      const side = player.index === 3 ? -1 : 1;
      placePlayer(player, centreX + side * 26, centreY + (player.index === 3 ? -30 : 30));
    } else {
      const spot = formationPosition(player.team, player.index, attackingRight);
      placePlayer(player, spot.x, spot.y);
    }
    player.faceX = player.team.attacksRight ? 1 : -1;
    player.faceY = 0;
  }
  resetBall(match.ball, centreX, centreY);
  match.ball.owner = match.players.find(
    (p) => p.team.id === kickoffTeam && p.role === 'forward' && p.index === 3,
  );
  match.kickoffTeam = kickoffTeam;
}

export function startMatch(match) {
  match.score = [0, 0];
  match.goals = [];
  match.half = 1;
  match.minutesPlayed = 0;
  match.crowdExcitement = 0.4;
  resetPositions(match, 0);
  match.phase = PHASE.kickoff;
  match.phaseTime = 0;
  match.audio.unlock();
  match.audio.whistle(1);
}

function switchControl(match) {
  const home = match.players.filter((p) => p.team === TEAMS[0] && p.role !== 'keeper');
  const ball = match.ball;
  let best = home[0];
  let bestDistance = Infinity;
  for (const player of home) {
    const d = distanceToBall(player, ball);
    if (d < bestDistance) {
      bestDistance = d;
      best = player;
    }
  }
  match.controlled = best;
}

function nearestHomeTeammate(player, match, towardX, towardY) {
  let best = null;
  let bestScore = -Infinity;
  for (const other of match.players) {
    if (other.team !== player.team || other === player || other.role === 'keeper') continue;
    const dx = other.x - player.x;
    const dy = other.y - player.y;
    const distance = Math.hypot(dx, dy) || 1;
    let alignment = 1;
    if (towardX !== undefined) {
      alignment = (dx * (towardX - player.x) + dy * (towardY - player.y)) / (distance * Math.hypot(towardX - player.x, towardY - player.y) || 1);
    }
    const forward = (other.x - player.x) * (player.team.attacksRight ? 1 : -1);
    const score = alignment * 2 + forward / 300 - distance / 900;
    if (score > bestScore) {
      bestScore = score;
      best = other;
    }
  }
  return best;
}

function humanPass(match, actions) {
  const player = match.controlled;
  const ball = match.ball;
  if (ball.owner !== player) return;
  let target = null;
  if (actions.click) {
    // A click on a teammate passes to them; a click on open grass passes there.
    const clicked = match.players.find(
      (p) => p.team === player.team && p !== player && Math.hypot(p.x - actions.clickX, p.y - actions.clickY) < 34,
    );
    if (clicked) target = clicked;
    else {
      kickBall(ball, actions.clickX, actions.clickY, BALL.passSpeed, 0, player);
      match.audio.pass();
      return;
    }
  } else {
    target = nearestHomeTeammate(player, match, player.x + player.faceX * 100, player.y + player.faceY * 100);
  }
  if (!target) return;
  const leadX = target.x + target.vx * 0.25;
  const leadY = target.y + target.vy * 0.25;
  kickBall(ball, leadX, leadY, BALL.passSpeed, 0, player);
  match.audio.pass();
}

function humanShoot(match) {
  const player = match.controlled;
  const ball = match.ball;
  if (ball.owner !== player) return;
  const target = aiGoalCentre(player.team);
  // Shoot at the corner farthest from where the keeper stands.
  const keeper = match.players.find((p) => p.team !== player.team && p.role === 'keeper');
  const centreY = (PITCH.top + PITCH.bottom) / 2;
  const farSide = keeper && keeper.y < centreY ? 1 : -1;
  const jitter = farSide * 52 + (match.rng() - 0.5) * 20;
  const distanceToGoal = Math.hypot(target.x - player.x, target.y - player.y);
  const rise = distanceToGoal > 320 ? BALL.shotRiseSpeed : BALL.shotRiseSpeed * 0.5;
  kickBall(ball, target.x, target.y + jitter, BALL.shootSpeed, rise, player);
  match.audio.kick(1);
}

function onGoal(match, scoringTeam) {
  match.score[scoringTeam.id] += 1;
  const scorer = match.ball.lastTouch;
  match.lastScorer = scorer;
  match.goals.push({
    team: scoringTeam.id,
    scorer: scorer ? scorer.name : 'Comets',
    minute: Math.floor(match.minutesPlayed) + 1,
    half: match.half,
  });
  match.phase = PHASE.goal;
  match.phaseTime = 0;
  match.crowdExcitement = 1;
  match.banner = `${scoringTeam.name.toUpperCase()} SCORE!`;
  match.bannerTime = 0;
  match.audio.goal();
}

function endHalf(match) {
  if (match.half === 1) {
    match.half = 2;
    match.phase = PHASE.halftime;
    match.phaseTime = 0;
    match.audio.whistle(2);
    resetPositions(match, 1);
  } else {
    match.phase = PHASE.fulltime;
    match.phaseTime = 0;
    match.audio.whistle(3);
    match.crowdExcitement = 0.8;
  }
}

function stepPlay(match, input, dt) {
  const actions = input.consumeActions();
  const ball = match.ball;

  // Control follows the ball: whoever on the home team has it is yours, and
  // when nobody has it you take the home outfield player nearest the ball.
  if (ball.owner && ball.owner.team === TEAMS[0] && ball.owner.role !== 'keeper') {
    match.controlled = ball.owner;
  } else if (!ball.owner || ball.owner.team !== TEAMS[0]) {
    switchControl(match);
  }
  const controlled = match.controlled;

  if (actions.pass) humanPass(match, actions);
  if (actions.shoot) humanShoot(match);
  if (actions.click && ball.owner === controlled) humanPass(match, actions);

  if (ball.owner === controlled) {
    movePlayer(controlled, input.moveX, input.moveY, dt, input.sprint);
    dribbleBall(ball, controlled);
    controlled.hasBallTimer += dt;
  } else if (ball.owner && ball.owner.team === TEAMS[0]) {
    // A teammate has it: the human's player runs into space.
    const spot = formationSpot(controlled);
    movePlayer(controlled, spot.x - controlled.x, spot.y - controlled.y, dt, false);
  }

  for (const player of match.players) {
    if (player === controlled) continue;
    if (player.role === 'keeper') stepKeeperAi(player, match, dt, match.rng);
    else stepOutfieldAi(player, match, dt, match.rng);
  }

  // The ball can be won back by the human's player pressing the carrier.
  if (ball.owner && ball.owner.team !== TEAMS[0] && ball.owner !== controlled) {
    // The human's player can win it back by standing on the carrier.
    const d = distanceToBall(controlled, ball);
    if (d < PLAYER.radius + BALL.radius + 6) {
      controlled.stealTimer += dt;
      if (controlled.stealTimer > PLAYER.stealCooldownSeconds) {
        controlled.stealTimer = 0;
        ball.owner = controlled;
        ball.lastTouch = controlled;
        match.audio.pass();
      }
    } else {
      controlled.stealTimer = 0;
    }
  }
  if (!ball.owner) {
    // A loose ball rolling to the human's feet is trapped.
    if (distanceToBall(controlled, ball) < PLAYER.radius + BALL.radius + 4 && Math.hypot(ball.vx, ball.vy) < 320) {
      ball.owner = controlled;
      ball.lastTouch = controlled;
    }
  }

  const goalEvent = stepBall(ball, dt);
  if (goalEvent === 'goal-left') onGoal(match, TEAMS[1]);
  else if (goalEvent === 'goal-right') onGoal(match, TEAMS[0]);
  else if (goalEvent === 'bounce') match.audio.bounce();

  match.minutesPlayed += dt;
  match.crowdExcitement = Math.max(0.2, match.crowdExcitement - dt * 0.12);
  if (match.minutesPlayed >= MATCH.halfMinutes * match.half) endHalf(match);
}

function formationSpot(player) {
  const spots = [
    { x: 0.28, y: 0.24 },
    { x: 0.28, y: 0.76 },
    { x: 0.58, y: 0.32 },
    { x: 0.58, y: 0.68 },
  ];
  const spot = spots[player.index - 1] || { x: 0.5, y: 0.5 };
  const xFraction = player.team.attacksRight ? spot.x : 1 - spot.x;
  return {
    x: PITCH.left + xFraction * (PITCH.right - PITCH.left),
    y: PITCH.top + spot.y * (PITCH.bottom - PITCH.top),
  };
}

export function clockText(match) {
  const minute = Math.min(Math.floor(match.minutesPlayed) + 1, MATCH.halfMinutes * MATCH.halves);
  return `${match.half === 1 ? '1H' : '2H'} ${minute}'`;
}

export function stepMatch(match, input, dt) {
  match.phaseTime += dt;
  match.titleTime += dt;
  if (match.banner) {
    match.bannerTime += dt;
    if (match.bannerTime > 2.4) match.banner = null;
  }

  if (match.phase === PHASE.title) {
    const actions = input.consumeActions();
    if (actions.any) {
      match.audio.unlock();
      startMatch(match);
    }
    // Idle title scene: the squads hold formation and the ball rests centre.
    return;
  }

  if (match.phase === PHASE.kickoff) {
    if (match.phaseTime >= MATCH.kickoffCountdownSeconds) {
      match.phase = PHASE.play;
      match.phaseTime = 0;
    }
    return;
  }

  if (match.phase === PHASE.play) {
    stepPlay(match, input, dt);
    return;
  }

  if (match.phase === PHASE.goal) {
    input.consumeActions();
    stepBall(match.ball, dt);
    if (match.phaseTime >= MATCH.goalCelebrationSeconds) {
      // The team that conceded kicks off, chasing the game.
      const nextKickoff = match.lastScorer && match.lastScorer.team === TEAMS[0] ? 1 : 0;
      resetPositions(match, nextKickoff);
      match.phase = PHASE.kickoff;
      match.phaseTime = 0;
    }
    return;
  }

  if (match.phase === PHASE.halftime) {
    input.consumeActions();
    if (match.phaseTime >= MATCH.halftimeSeconds) {
      match.phase = PHASE.kickoff;
      match.phaseTime = 0;
      match.audio.whistle(1);
    }
    return;
  }

  if (match.phase === PHASE.fulltime) {
    const actions = input.consumeActions();
    if (actions.any) {
      match.audio.unlock();
      startMatch(match);
    }
  }
}
