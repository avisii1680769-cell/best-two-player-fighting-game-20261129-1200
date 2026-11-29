// Ember Clash — everything drawn: the pier at dusk, the two fighters
// (procedural vector art, distinct silhouettes), HUD, banners and floats.
import { CANVAS_H, CANVAS_W, GROUND_Y, MAX_HEALTH, MAX_METER, MOVES, PROJECTILE_R } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export function drawStage(ctx, time) {
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#2b1a4e');
  sky.addColorStop(0.45, '#7a2d5e');
  sky.addColorStop(0.75, '#e2603f');
  sky.addColorStop(1, '#ffb347');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, GROUND_Y + 4);
  // Low sun.
  const sunX = 640, sunY = 430;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255,214,120,0.95)');
  glow.addColorStop(0.4, 'rgba(255,150,70,0.55)');
  glow.addColorStop(1, 'rgba(255,150,70,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 52, 0, Math.PI * 2);
  ctx.fill();
  // Sea with slow waves.
  ctx.fillStyle = '#1d3a5f';
  ctx.fillRect(0, 470, CANVAS_W, GROUND_Y - 470);
  ctx.strokeStyle = 'rgba(255,190,110,0.35)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 4; row++) {
    const y = 492 + row * 26;
    ctx.beginPath();
    for (let x = 0; x <= CANVAS_W; x += 16) {
      const yy = y + Math.sin(x * 0.02 + time * 0.03 + row * 1.7) * 4;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Distant headland.
  ctx.fillStyle = '#241a3d';
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.lineTo(180, 400);
  ctx.lineTo(330, 470);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(980, 470);
  ctx.lineTo(1120, 415);
  ctx.lineTo(1280, 470);
  ctx.closePath();
  ctx.fill();

  // Pier planks.
  ctx.fillStyle = '#5d3a26';
  ctx.fillRect(0, GROUND_Y, CANVAS_W, CANVAS_H - GROUND_Y);
  ctx.fillStyle = '#6e452e';
  for (let x = 0; x < CANVAS_W; x += 64) ctx.fillRect(x, GROUND_Y, 58, CANVAS_H - GROUND_Y);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= CANVAS_W; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y);
    ctx.lineTo(x, CANVAS_H);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,180,90,0.10)';
  ctx.fillRect(0, GROUND_Y, CANVAS_W, 6);
  // Pier posts and lanterns.
  for (const lx of [110, 640, 1170]) {
    ctx.fillStyle = '#4a2d1d';
    ctx.fillRect(lx - 5, GROUND_Y - 92, 10, 92);
    const flick = 0.85 + Math.sin(time * 0.09 + lx) * 0.15;
    const lg = ctx.createRadialGradient(lx, GROUND_Y - 104, 2, lx, GROUND_Y - 104, 46);
    lg.addColorStop(0, `rgba(255,205,110,${0.85 * flick})`);
    lg.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(lx - 48, GROUND_Y - 152, 96, 96);
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath();
    ctx.arc(lx, GROUND_Y - 104, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3a2214';
    ctx.lineWidth = 2;
    ctx.strokeRect(lx - 11, GROUND_Y - 116, 22, 24);
  }
}

function drawFighter(ctx, f, time) {
  const d = f.def;
  const dir = f.facing;
  const bob = f.state === 'idle' ? Math.sin(time * 0.08 + f.x) * 2 : 0;
  ctx.save();
  ctx.translate(f.x, f.y - bob * (f.onGround ? 1 : 0));
  ctx.scale(dir, 1);

  // KO: lying flat on the pier.
  if (f.state === 'ko') {
    ctx.rotate(0.06);
    ctx.fillStyle = d.bodyDark;
    rr(ctx, -70, -26, 140, 30, 12);
    ctx.fill();
    ctx.fillStyle = d.skin;
    ctx.beginPath();
    ctx.arc(78, -14, 15, 0, Math.PI * 2);
    ctx.fill();
    // Dizzy swirl.
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(78, -40, 7 + Math.sin(time * 0.2) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  const crouch = f.crouching || f.state === 'block' && f.crouching;
  const lean = f.state === 'hit' ? -0.18 : f.state === 'attack' && f.move === 'heavy' ? 0.22 : 0;
  const hipY = crouch ? -52 : -62;
  const shoulderY = crouch ? -104 : -118;
  const headY = crouch ? -128 : -140;
  const headR = 17;

  ctx.rotate(lean);
  // Tail (Ember) / wave sash (Tide).
  if (f.def.id === 'ember') {
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.moveTo(-14, hipY + 6);
    ctx.quadraticCurveTo(-52, hipY - 6 + Math.sin(time * 0.1) * 5, -58, hipY - 34);
    ctx.quadraticCurveTo(-40, hipY - 26, -26, hipY - 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath();
    ctx.arc(-56, hipY - 30, 7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = d.trim;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-12, hipY + 4);
    ctx.quadraticCurveTo(-40, hipY + 10 + Math.sin(time * 0.1) * 4, -52, hipY + 26);
    ctx.stroke();
  }

  // Legs.
  const walkSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
  const airTuck = !f.onGround;
  const legColor = d.pants;
  if (airTuck) {
    limb(ctx, 0, hipY, -14, -8, 11, legColor);
    limb(ctx, 0, hipY, 16, -14, 11, legColor);
  } else if (f.state === 'attack' && f.move === 'kick') {
    const ext = attackExt(f);
    limb(ctx, 0, hipY, -12, -2, 11, legColor);
    limb(ctx, 0, hipY, 34 + ext * 52, -34, 12, legColor);
    ctx.fillStyle = d.body;
    ctx.beginPath();
    ctx.arc(38 + ext * 52, -34, 8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    limb(ctx, 0, hipY, -10 + walkSwing, -2, 11, legColor);
    limb(ctx, 0, hipY, 12 - walkSwing, -2, 11, legColor);
  }

  // Torso.
  ctx.fillStyle = d.body;
  rr(ctx, -20, shoulderY, 40, hipY - shoulderY + 8, 10);
  ctx.fill();
  ctx.fillStyle = d.trim;
  ctx.fillRect(-20, shoulderY + 26, 40, 4);

  // Arms.
  const armColor = d.body;
  const guardY = shoulderY + 16;
  if (f.state === 'attack') {
    const ext = attackExt(f);
    if (f.move === 'jab') {
      limb(ctx, 8, guardY, 30 + ext * 44, guardY - 4, 10, armColor);
      limb(ctx, -8, guardY + 6, -2, guardY + 22, 10, armColor);
      ctx.fillStyle = d.skin;
      ctx.beginPath();
      ctx.arc(34 + ext * 44, guardY - 4, 7, 0, Math.PI * 2);
      ctx.fill();
    } else if (f.move === 'heavy') {
      limb(ctx, 8, guardY, 26 + ext * 56, guardY + 6, 12, armColor);
      limb(ctx, -6, guardY, 20 + ext * 40, guardY - 18, 11, armColor);
      ctx.fillStyle = d.skin;
      ctx.beginPath();
      ctx.arc(30 + ext * 56, guardY + 6, 8, 0, Math.PI * 2);
      ctx.fill();
    } else if (f.move === 'uppercut') {
      limb(ctx, 8, guardY, 22 + ext * 10, guardY - 34 - ext * 30, 11, armColor);
      limb(ctx, -8, guardY + 6, -4, guardY + 24, 10, armColor);
      ctx.fillStyle = d.skin;
      ctx.beginPath();
      ctx.arc(24 + ext * 10, guardY - 36 - ext * 30, 7, 0, Math.PI * 2);
      ctx.fill();
    } else if (f.move === 'special') {
      limb(ctx, 8, guardY, 34 + ext * 22, guardY - 6, 10, armColor);
      limb(ctx, -8, guardY + 6, -2, guardY + 22, 10, armColor);
      const g = ctx.createRadialGradient(44 + ext * 22, guardY - 6, 2, 44 + ext * 22, guardY - 6, 22);
      g.addColorStop(0, d.projectile.core);
      g.addColorStop(0.5, d.projectile.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(44 + ext * 22, guardY - 6, 20, 0, Math.PI * 2);
      ctx.fill();
    } else {
      limb(ctx, 8, guardY, 26, guardY + 4, 10, armColor);
      limb(ctx, -8, guardY + 6, -2, guardY + 22, 10, armColor);
    }
  } else if (f.state === 'block' || f.state === 'blockstun') {
    limb(ctx, 8, guardY, 26, guardY - 16, 10, armColor);
    limb(ctx, -8, guardY + 4, 24, guardY - 4, 10, armColor);
    ctx.fillStyle = d.skin;
    ctx.beginPath();
    ctx.arc(26, guardY - 16, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'win') {
    const wave = Math.sin(time * 0.15) * 6;
    limb(ctx, 8, guardY, 30, guardY - 46 + wave, 10, armColor);
    limb(ctx, -8, guardY + 6, -2, guardY + 22, 10, armColor);
  } else {
    const g = Math.sin(time * 0.08 + f.x) * 2;
    limb(ctx, 8, guardY, 24, guardY + 2 + g, 10, armColor);
    limb(ctx, -8, guardY + 6, -4, guardY + 20 - g, 10, armColor);
  }

  // Head.
  ctx.fillStyle = d.skin;
  ctx.beginPath();
  ctx.arc(4, headY, headR, 0, Math.PI * 2);
  ctx.fill();
  if (f.def.id === 'ember') {
    // Fox ears.
    ctx.fillStyle = d.body;
    ctx.beginPath();
    ctx.moveTo(-6, headY - 12);
    ctx.lineTo(-12, headY - 30);
    ctx.lineTo(2, headY - 18);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(10, headY - 13);
    ctx.lineTo(18, headY - 30);
    ctx.lineTo(22, headY - 14);
    ctx.closePath();
    ctx.fill();
    // Flame hair.
    ctx.fillStyle = d.hair;
    ctx.beginPath();
    ctx.moveTo(-12, headY - 10);
    ctx.quadraticCurveTo(-16, headY - 26, -4, headY - 24);
    ctx.quadraticCurveTo(0, headY - 38 - Math.sin(time * 0.12) * 3, 8, headY - 24);
    ctx.quadraticCurveTo(20, headY - 26, 18, headY - 8);
    ctx.quadraticCurveTo(6, headY - 18, -12, headY - 10);
    ctx.closePath();
    ctx.fill();
  } else {
    // Hood.
    ctx.fillStyle = d.bodyDark;
    ctx.beginPath();
    ctx.arc(4, headY - 2, headR + 4, Math.PI * 0.9, Math.PI * 2.05);
    ctx.quadraticCurveTo(24, headY - 6, 20, headY + 10);
    ctx.quadraticCurveTo(10, headY + 2, 4, headY + 6);
    ctx.closePath();
    ctx.fill();
    // Trident crest.
    ctx.strokeStyle = d.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(4, headY - headR - 2);
    ctx.lineTo(4, headY - headR - 16);
    ctx.moveTo(-4, headY - headR - 6);
    ctx.lineTo(-6, headY - headR - 14);
    ctx.moveTo(12, headY - headR - 6);
    ctx.lineTo(14, headY - headR - 14);
    ctx.stroke();
  }
  // Eye.
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(12, headY - 2, 2.5, 0, Math.PI * 2);
  ctx.fill();
  // Block spark handled by particles; add a faint guard shimmer while blocking.
  if (f.state === 'block') {
    ctx.strokeStyle = 'rgba(159,216,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(34, headY - 20, 26, -1.2, 1.2);
    ctx.stroke();
  }
  ctx.restore();
}

function attackExt(f) {
  const move = MOVES[f.move];
  if (!move) return 0;
  const t = f.stateT;
  if (t < move.startup) return (t / Math.max(1, move.startup)) * 0.5;
  if (t < move.startup + move.active) return 1;
  const rec = t - move.startup - move.active;
  return Math.max(0, 1 - rec / Math.max(1, move.recovery));
}

export function drawWorld(ctx, world) {
  for (const p of world.projectiles) {
    const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, PROJECTILE_R + 12);
    g.addColorStop(0, p.core);
    g.addColorStop(0.45, p.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PROJECTILE_R + 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.core;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PROJECTILE_R * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const pt of world.particles) {
    const a = Math.max(0, pt.life / pt.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = pt.color;
    if (pt.kind === 'spark') {
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(Math.atan2(pt.vy, pt.vx));
      ctx.fillRect(-pt.size * 2, -1, pt.size * 4, 2);
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  for (const fl of world.floaters) {
    const a = Math.max(0, fl.life / fl.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = fl.color;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 4;
    ctx.strokeText(fl.text, fl.x, fl.y);
    ctx.fillText(fl.text, fl.x, fl.y);
    ctx.globalAlpha = 1;
  }
}

export function drawHUD(ctx, game) {
  const [a, b] = game.fighters;
  const barW = 470, barH = 26, y = 26;
  // Health bars.
  drawHealthBar(ctx, 60, y, barW, barH, a.health, '#e23b2e', false);
  drawHealthBar(ctx, CANVAS_W - 60 - barW, y, barW, barH, b.health, '#1f6fd6', true);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(a.def.name.toUpperCase(), 60, y + barH + 26);
  ctx.textAlign = 'right';
  ctx.fillText(b.def.name.toUpperCase(), CANVAS_W - 60, y + barH + 26);
  // Round win pips.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < a.wins ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(70 + i * 24, y + barH + 48, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < b.wins ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(CANVAS_W - 70 - i * 24, y + barH + 48, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Timer.
  ctx.fillStyle = 'rgba(10,10,24,0.72)';
  rr(ctx, CANVAS_W / 2 - 42, y - 6, 84, 62, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(game.timer))), CANVAS_W / 2, y + 36);
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText(`ROUND ${game.round}`, CANVAS_W / 2, y + 52);
  // Meter bars.
  drawMeter(ctx, 60, CANVAS_H - 34, barW, 12, a.meter, a.def.body);
  drawMeter(ctx, CANVAS_W - 60 - barW, CANVAS_H - 34, barW, 12, b.meter, b.def.body);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('METER', 60, CANVAS_H - 40);
  ctx.textAlign = 'right';
  ctx.fillText('METER', CANVAS_W - 60, CANVAS_H - 40);
  if (a.meter >= MAX_METER) {
    ctx.fillStyle = '#ffd23e';
    ctx.textAlign = 'left';
    ctx.fillText('SPECIAL READY — J', 60, CANVAS_H - 52);
  }
  if (b.meter >= MAX_METER) {
    ctx.fillStyle = '#ffd23e';
    ctx.textAlign = 'right';
    ctx.fillText("SPECIAL READY — '", CANVAS_W - 60, CANVAS_H - 52);
  }
}

function drawHealthBar(ctx, x, y, w, h, health, color, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x - 2, y - 2, w + 4, h + 4, 6);
  ctx.fill();
  const frac = Math.max(0, health / MAX_HEALTH);
  const fillW = w * frac;
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, '#ffe08a');
  grad.addColorStop(0.5, color);
  grad.addColorStop(1, '#7d130c');
  ctx.fillStyle = grad;
  if (flip) {
    ctx.fillRect(x + w - fillW, y, fillW, h);
  } else {
    ctx.fillRect(x, y, fillW, h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
}

function drawMeter(ctx, x, y, w, h, meter, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * (meter / MAX_METER), h);
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.strokeRect(x, y, w, h);
}

export function drawBanner(ctx, text, sub, color = '#ffd23e') {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 24;
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(20,8,4,0.9)';
  ctx.strokeText(text, CANVAS_W / 2, 300);
  ctx.fillStyle = color;
  ctx.fillText(text, CANVAS_W / 2, 300);
  if (sub) {
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(sub, CANVAS_W / 2, 348);
    ctx.fillStyle = '#fff';
    ctx.fillText(sub, CANVAS_W / 2, 348);
  }
  ctx.restore();
}

export function drawTitle(ctx, game, time) {
  ctx.fillStyle = 'rgba(8,6,20,0.45)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.font = 'bold 96px Georgia, serif';
  ctx.fillStyle = '#ffb347';
  ctx.shadowColor = '#e23b2e';
  ctx.shadowBlur = 30;
  ctx.fillText('EMBER CLASH', CANVAS_W / 2, 190);
  ctx.shadowBlur = 0;
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText('Two fighters. One pier. First to two rounds.', CANVAS_W / 2, 232);
  // Fighter select cards.
  const cards = [
    { id: 'ember', x: 330, name: 'EMBER', sub: 'Crimson Fox · Flame Hair', color: '#e23b2e' },
    { id: 'tide', x: 700, name: 'TIDE', sub: 'Wave Warden · Trident Crest', color: '#1f6fd6' },
  ];
  for (const c of cards) {
    const selected = game.p1Id === c.id;
    ctx.fillStyle = selected ? 'rgba(255,210,62,0.22)' : 'rgba(10,10,24,0.6)';
    rr(ctx, c.x, 280, 250, 110, 12);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd23e' : c.color;
    ctx.lineWidth = selected ? 4 : 2;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(c.name, c.x + 125, 322);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = '#cdd6e4';
    ctx.fillText(c.sub, c.x + 125, 350);
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = selected ? '#ffd23e' : '#8fa0b5';
    ctx.fillText(selected ? 'PLAYER 1 ★' : 'click to pick as P1', c.x + 125, 376);
  }
  // Start button.
  ctx.fillStyle = '#e23b2e';
  rr(ctx, CANVAS_W / 2 - 130, 430, 260, 64, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('START FIGHT', CANVAS_W / 2, 472);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#e8e2d5';
  ctx.fillText('P1 Ember — A/D move · W jump · S block · F jab · G kick · H heavy · J special', CANVAS_W / 2, 540);
  ctx.fillText("P2 Tide — ←/→ move · ↑ jump · ↓ block · , jab · . kick · / heavy · ' special", CANVAS_W / 2, 564);
  ctx.fillText('P pause · R restart · M mute · C CPU opponent for P2 · double-tap ←/→ to dash', CANVAS_W / 2, 588);
  ctx.fillStyle = '#ffd23e';
  ctx.fillText(game.cpu ? 'CPU OPPONENT: ON (press C to play 2-player)' : 'Two-player local — press C for a CPU opponent', CANVAS_W / 2, 620);
}

export function drawMatchEnd(ctx, game) {
  ctx.fillStyle = 'rgba(8,6,20,0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const winner = game.matchWinner;
  drawBanner(ctx, `${winner.def.name.toUpperCase()} WINS!`, `${winner.def.name} takes the pier ${game.fighters[0].wins}–${game.fighters[1].wins}`, winner.def.body);
  ctx.fillStyle = '#e23b2e';
  rr(ctx, CANVAS_W / 2 - 130, 420, 260, 64, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('REMATCH', CANVAS_W / 2, 462);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#e8e2d5';
  ctx.fillText('or press R to restart', CANVAS_W / 2, 520);
}

export { drawFighter };
