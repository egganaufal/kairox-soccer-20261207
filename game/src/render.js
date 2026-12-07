// Rendering for Comet Cup: the stadium, the striped pitch with its markings,
// the two kits, the ball, the crowd, the scoreboard and every overlay screen.
// Everything is drawn with canvas paths, so the game needs no image files.
import { BALL, GOAL, MATCH, PITCH, PLAYER, TEAMS, VIEW } from './config.js';
import { clockText, PHASE } from './match.js';
import { createRng } from './rng.js';

const CROWD_COLORS = ['#f4d35e', '#ee964b', '#f95738', '#ffffff', '#8ecae6', '#ff8fa3', '#90be6d', '#f9c74f'];
const crowdSeats = buildCrowdSeats();

function buildCrowdSeats() {
  const rng = createRng(99);
  const seats = [];
  const bands = [
    { y0: 8, y1: 92, stepX: 22, stepY: 16 },
    { y0: 628, y1: 712, stepX: 22, stepY: 16 },
    { x0: 6, x1: 84, stepY: 18, stepX: 16 },
    { x0: 1196, x1: 1274, stepY: 18, stepX: 16 },
  ];
  for (const band of bands) {
    if (band.y0 !== undefined) {
      for (let y = band.y0; y < band.y1; y += band.stepY) {
        for (let x = 14; x < VIEW.width - 14; x += band.stepX) {
          if (rng() < 0.22) continue;
          seats.push({ x: x + (rng() - 0.5) * 8, y: y + (rng() - 0.5) * 6, color: CROWD_COLORS[Math.floor(rng() * CROWD_COLORS.length)], phase: rng() * Math.PI * 2, size: 3 + rng() * 2.5 });
        }
      }
    } else {
      for (let x = band.x0; x < band.x1; x += band.stepX) {
        for (let y = 120; y < 600; y += band.stepY) {
          if (rng() < 0.22) continue;
          seats.push({ x: x + (rng() - 0.5) * 6, y: y + (rng() - 0.5) * 6, color: CROWD_COLORS[Math.floor(rng() * CROWD_COLORS.length)], phase: rng() * Math.PI * 2, size: 3 + rng() * 2.5 });
        }
      }
    }
  }
  return seats;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStands(ctx, match, time) {
  ctx.fillStyle = '#1b2a4a';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const excitement = match.crowdExcitement;
  for (const seat of crowdSeats) {
    const bounce = Math.sin(time * 6 + seat.phase) * excitement * 5;
    ctx.fillStyle = seat.color;
    ctx.globalAlpha = 0.55 + excitement * 0.45;
    ctx.beginPath();
    ctx.arc(seat.x, seat.y + bounce - excitement * 3, seat.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Advertising boards between the stands and the pitch.
  ctx.fillStyle = '#0f1c33';
  ctx.fillRect(0, PITCH.top - 14, VIEW.width, 10);
  ctx.fillRect(0, PITCH.bottom + 4, VIEW.width, 10);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('★ COMET CUP ★   MAKE.FUN   ★   ORIGINAL FOOTBALL, NO REPLAYS   ★', VIEW.width / 2, PITCH.top - 5);
  ctx.fillText('CRIMSON COMETS  ·  AZURE ARROWS  ·  COMET CUP  ·  MAKE.FUN', VIEW.width / 2, PITCH.bottom + 13);
}

function drawPitch(ctx) {
  const stripes = 10;
  const stripeWidth = (PITCH.right - PITCH.left) / stripes;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#3aa655' : '#329a4c';
    ctx.fillRect(PITCH.left + i * stripeWidth, PITCH.top, stripeWidth + 1, PITCH.bottom - PITCH.top);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  // Halfway line and centre circle.
  const centreX = (PITCH.left + PITCH.right) / 2;
  const centreY = (PITCH.top + PITCH.bottom) / 2;
  ctx.beginPath();
  ctx.moveTo(centreX, PITCH.top);
  ctx.lineTo(centreX, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(centreX, centreY, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(centreX, centreY, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, six-yard boxes and arcs, both ends.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.left : PITCH.right;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(x0, centreY - 130, 150 * dir, 260);
    ctx.strokeRect(x0, centreY - 70, 62 * dir, 140);
    ctx.beginPath();
    ctx.arc(x0 + 105 * dir, centreY, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x0 + 150 * dir, centreY, 58, side === 0 ? -Math.PI / 3.2 : Math.PI - Math.PI / 3.2, side === 0 ? Math.PI / 3.2 : Math.PI + Math.PI / 3.2);
    ctx.stroke();
  }
  for (const [cx, cy, start] of [
    [PITCH.left, PITCH.top, 0],
    [PITCH.right, PITCH.top, Math.PI / 2],
    [PITCH.left, PITCH.bottom, -Math.PI / 2],
    [PITCH.right, PITCH.bottom, Math.PI],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 18, start, start + Math.PI / 2);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  const centreY = (PITCH.top + PITCH.bottom) / 2;
  const halfMouth = GOAL.mouth / 2;
  for (const side of [0, 1]) {
    const goalX = side === 0 ? PITCH.left : PITCH.right;
    const outerX = side === 0 ? goalX - GOAL.depth : goalX + GOAL.depth;
    // Net.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(goalX, outerX), centreY - halfMouth, GOAL.depth, GOAL.mouth);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i += 1) {
      const y = centreY - halfMouth + (GOAL.mouth / 5) * i;
      ctx.beginPath();
      ctx.moveTo(Math.min(goalX, outerX), y);
      ctx.lineTo(Math.max(goalX, outerX), y);
      ctx.stroke();
    }
    for (let i = 1; i < 3; i += 1) {
      const x = Math.min(goalX, outerX) + (GOAL.depth / 3) * i;
      ctx.beginPath();
      ctx.moveTo(x, centreY - halfMouth);
      ctx.lineTo(x, centreY + halfMouth);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(goalX - GOAL.post / 2, centreY - halfMouth - GOAL.post / 2, GOAL.post, GOAL.post);
    ctx.fillRect(goalX - GOAL.post / 2, centreY + halfMouth - GOAL.post / 2, GOAL.post, GOAL.post);
    ctx.fillRect(goalX - GOAL.post / 2, centreY - halfMouth, GOAL.post, GOAL.mouth);
  }
}

function drawPlayer(ctx, player, match, time) {
  const team = player.team;
  const isControlled = match.controlled === player && match.phase === PHASE.play;
  // Drop shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(player.x + 2, player.y + PLAYER.radius * 0.85, PLAYER.radius, PLAYER.radius * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ring under the controlled player.
  if (isControlled) {
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER.radius + 6 + Math.sin(time * 5) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Keeper dive leans the body sideways.
  const lean = player.dive > 0 ? player.diveDirection * player.dive * 10 : 0;
  // Body: shirt circle with a darker band, shorts and head.
  ctx.fillStyle = team.shirt;
  ctx.beginPath();
  ctx.arc(player.x + lean * 0.4, player.y, PLAYER.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = team.shirtDark;
  ctx.beginPath();
  ctx.arc(player.x + lean * 0.4, player.y + PLAYER.radius * 0.45, PLAYER.radius * 0.92, 0, Math.PI);
  ctx.fill();
  // Head.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(player.x + lean * 0.5, player.y - 2, 6.5, 0, Math.PI * 2);
  ctx.fill();
  // Facing tick.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(player.x, player.y);
  ctx.lineTo(player.x + player.faceX * (PLAYER.radius + 4), player.y + player.faceY * (PLAYER.radius + 4));
  ctx.stroke();
  // Number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), player.x + lean * 0.4, player.y + 1);
  // Name tag for the controlled player.
  if (isControlled) {
    ctx.font = 'bold 12px system-ui, sans-serif';
    const label = `${player.name}  ·  YOU`;
    const width = ctx.measureText(label).width + 14;
    ctx.fillStyle = 'rgba(10,20,40,0.85)';
    roundRect(ctx, player.x - width / 2, player.y - PLAYER.radius - 30, width, 20, 10);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.fillText(label, player.x, player.y - PLAYER.radius - 19);
    // Stamina bar.
    const barWidth = 44;
    const staminaRatio = player.stamina / PLAYER.staminaMax;
    ctx.fillStyle = 'rgba(10,20,40,0.7)';
    roundRect(ctx, player.x - barWidth / 2, player.y + PLAYER.radius + 6, barWidth, 6, 3);
    ctx.fill();
    ctx.fillStyle = staminaRatio > 0.35 ? '#7bd88a' : '#ff6b6b';
    roundRect(ctx, player.x - barWidth / 2, player.y + PLAYER.radius + 6, barWidth * staminaRatio, 6, 3);
    ctx.fill();
  }
  ctx.textBaseline = 'alphabetic';
}

function drawBall(ctx, ball) {
  // Trail while it flies.
  if (ball.trail.length > 1) {
    for (let i = 0; i < ball.trail.length; i += 1) {
      const point = ball.trail[i];
      const alpha = (i / ball.trail.length) * 0.22;
      ctx.fillStyle = `rgba(255,255,255,${alpha})`;
      ctx.beginPath();
      ctx.arc(point.x, point.y - point.z, BALL.radius * (0.35 + (i / ball.trail.length) * 0.45), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Shadow shrinks as the ball rises.
  const shadowScale = Math.max(0.4, 1 - ball.z / 260);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 3, ball.y + BALL.radius * 0.9, BALL.radius * shadowScale, BALL.radius * 0.45 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  // The ball itself, lifted by its height.
  const bx = ball.x;
  const by = ball.y - ball.z;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(bx, by, BALL.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1b1b1b';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#1b1b1b';
  ctx.beginPath();
  ctx.arc(bx, by, 2.6, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i += 1) {
    const angle = (i / 5) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.arc(bx + Math.cos(angle) * 5.2, by + Math.sin(angle) * 5.2, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawScoreboard(ctx, match) {
  const width = 560;
  const x = (VIEW.width - width) / 2;
  const y = 10;
  const height = 52;
  ctx.fillStyle = 'rgba(8,16,32,0.92)';
  roundRect(ctx, x, y, width, height, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, width, height, 12);
  ctx.stroke();
  // Team chips.
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = TEAMS[0].shirt;
  ctx.fillText('CRIMSON COMETS', x + 168, y + 21);
  ctx.textAlign = 'left';
  ctx.fillStyle = TEAMS[1].shirt;
  ctx.fillText('AZURE ARROWS', x + width - 168, y + 21);
  // Score.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${match.score[0]}  –  ${match.score[1]}`, VIEW.width / 2, y + 27);
  // Clock and half.
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = match.phase === PHASE.fulltime ? '#ffd166' : '#ffffff';
  const clock = match.phase === PHASE.fulltime ? 'FULL TIME' : clockText(match);
  ctx.fillText(clock, VIEW.width / 2, y + 46);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.textAlign = 'right';
  ctx.fillText('COMET CUP', x + 168, y + 46);
  ctx.textAlign = 'left';
  ctx.fillText(match.muted ? 'MUTED · M' : 'M · MUTE', x + width - 168, y + 46);
}

function drawHintBar(ctx) {
  ctx.fillStyle = 'rgba(8,16,32,0.75)';
  roundRect(ctx, 330, VIEW.height - 34, 620, 26, 13);
  ctx.fill();
  ctx.fillStyle = '#e8eef7';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WASD / arrows move   ·   Shift sprint   ·   Space pass   ·   Z shoot   ·   Click a teammate to pass', VIEW.width / 2, VIEW.height - 16);
}

function drawBanner(ctx, match) {
  if (!match.banner) return;
  const progress = Math.min(1, match.bannerTime / 0.3);
  const scale = 0.7 + 0.3 * progress;
  ctx.save();
  ctx.translate(VIEW.width / 2, 250);
  ctx.scale(scale, scale);
  ctx.globalAlpha = Math.min(1, match.bannerTime * 4);
  ctx.fillStyle = 'rgba(8,16,32,0.85)';
  roundRect(ctx, -260, -52, 520, 104, 18);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  roundRect(ctx, -260, -52, 520, 104, 18);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GOAL!', 0, 6);
  const scorer = match.lastScorer ? `${match.lastScorer.name}  ·  ${match.score[0]}–${match.score[1]}` : '';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText(scorer, 0, 36);
  ctx.restore();
}

function drawOverlayPanel(ctx, title, lines, footer) {
  ctx.fillStyle = 'rgba(6,12,26,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const width = 640;
  const height = 120 + lines.length * 30 + 70;
  const x = (VIEW.width - width) / 2;
  const y = (VIEW.height - height) / 2;
  ctx.fillStyle = 'rgba(10,20,40,0.96)';
  roundRect(ctx, x, y, width, height, 20);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, width, height, 20);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, VIEW.width / 2, y + 64);
  ctx.fillStyle = '#ffffff';
  ctx.font = '17px system-ui, sans-serif';
  lines.forEach((line, i) => {
    ctx.fillText(line, VIEW.width / 2, y + 108 + i * 30);
  });
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(footer, VIEW.width / 2, y + height - 26);
}

export function render(ctx, match, time) {
  drawStands(ctx, match, time);
  drawPitch(ctx);
  drawGoals(ctx);
  // Players furthest up the pitch draw first so nearer ones overlap.
  const ordered = [...match.players].sort((a, b) => a.y - b.y);
  for (const player of ordered) drawPlayer(ctx, player, match, time);
  drawBall(ctx, match.ball);
  drawScoreboard(ctx, match);
  if (match.phase === PHASE.play || match.phase === PHASE.kickoff || match.phase === PHASE.goal) {
    drawHintBar(ctx);
  }
  drawBanner(ctx, match);

  if (match.phase === PHASE.kickoff) {
    const remaining = Math.max(0, MATCH.kickoffCountdownSeconds - match.phaseTime);
    ctx.fillStyle = 'rgba(8,16,32,0.85)';
    roundRect(ctx, VIEW.width / 2 - 190, 296, 380, 96, 18);
    ctx.fill();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    roundRect(ctx, VIEW.width / 2 - 190, 296, 380, 96, 18);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(remaining > 0.6 ? 'KICK-OFF' : 'PLAY!', VIEW.width / 2, 345);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(match.half === 1 ? 'First half' : 'Second half', VIEW.width / 2, 372);
  }

  if (match.phase === PHASE.title) {
    const lines = [
      'Crimson Comets  vs  Azure Arrows  ·  5-a-side  ·  two 45-minute halves',
      'Move with WASD or arrows — sprint with Shift and watch your stamina.',
      'Space passes to a teammate, Z shoots at goal, click a teammate to pass to them.',
      'Pass, press, shoot: shape the move, then finish it. First to the whistle wins.',
    ];
    drawOverlayPanel(ctx, 'COMET CUP', lines, 'Press Enter or click to kick off');
  }

  if (match.phase === PHASE.halftime) {
    const homeAhead = match.score[0] > match.score[1];
    const line = match.score[0] === match.score[1]
      ? 'All square at the break.'
      : `${homeAhead ? 'Crimson Comets' : 'Azure Arrows'} lead at the break.`;
    drawOverlayPanel(ctx, 'HALF TIME', [`${match.score[0]} – ${match.score[1]}`, line], 'Second half coming up…');
  }

  if (match.phase === PHASE.fulltime) {
    const winner = match.score[0] > match.score[1]
      ? 'CRIMSON COMETS WIN'
      : match.score[1] > match.score[0] ? 'AZURE ARROWS WIN' : 'IT ENDS ALL SQUARE';
    const lines = [`Final score:  Crimson Comets ${match.score[0]} – ${match.score[1]} Azure Arrows`];
    for (const goal of match.goals) {
      lines.push(`${goal.minute}'  ${goal.scorer}  (${goal.team === 0 ? 'Comets' : 'Arrows'})`);
    }
    if (match.goals.length === 0) lines.push('No goals — a goalless classic.');
    drawOverlayPanel(ctx, 'FULL TIME', [winner, ...lines], 'Press R or click to play again');
  }
}
