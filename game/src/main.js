// Ember Clash — game loop, rounds, timer, KO, match end and the state
// machine. This is the conductor: fighters.js fights, world.js holds the
// transient stuff, render.js draws, audio.js sounds.
import { ARENA, CANVAS_H, CANVAS_W, GROUND_Y, ROUND_TIME, ROUNDS_TO_WIN } from './config.js';
import { Fighter } from './fighters.js';
import { World } from './world.js';
import { AudioEngine } from './audio.js';
import { Input } from './input.js';
import { applyShot, shotFromURL } from './shots.js';
import {
  drawBanner, drawFighter, drawHUD, drawMatchEnd, drawStage, drawTitle, drawWorld,
} from './render.js';

// A simple CPU opponent for player 2 (solo practice, toggled with C).
class CpuBrain {
  constructor() {
    this.cooldown = 0;
    this.plan = null;
  }

  think(me, foe) {
    const dist = Math.abs(foe.x - me.x);
    const dir = foe.x > me.x ? 1 : -1;
    let moveDir = 0;
    let wantBlock = false;
    let wantJump = false;
    if (this.cooldown > 0) this.cooldown--;
    if (foe.state === 'attack' && dist < 200 && Math.random() < 0.35) wantBlock = true;
    else if (dist > 130) moveDir = dir;
    else if (Math.random() < 0.02) wantJump = true;
    else if (Math.random() < 0.01) moveDir = -dir; // back off now and then
    return { moveDir, wantBlock, wantJump };
  }

  takeAttack(me, foe) {
    if (this.cooldown > 0) return null;
    const dist = Math.abs(foe.x - me.x);
    if (me.state === 'attack' || me.state === 'hit' || me.state === 'blockstun') return null;
    let move = null;
    if (dist < 80 && Math.random() < 0.25) move = 'jab';
    else if (dist < 110 && Math.random() < 0.16) move = 'kick';
    else if (dist < 135 && Math.random() < 0.10) move = 'heavy';
    else if (dist < 90 && me.meter >= 25 && Math.random() < 0.08) move = 'uppercut';
    else if (me.meter >= 100 && dist > 200 && Math.random() < 0.12) move = 'special';
    if (move) this.cooldown = 30 + Math.floor(Math.random() * 30);
    return move;
  }
}

class Game {
  constructor() {
    this.canvas = document.getElementById('game');
    this.ctx = this.canvas.getContext('2d');
    this.input = new Input(this.canvas);
    this.audio = new AudioEngine();
    this.world = new World();
    this.cpu = false;
    this.cpuBrain = new CpuBrain();
    this.p1Id = 'ember';
    this.p2Id = 'tide';
    this.fighters = [new Fighter('ember', 430, 1), new Fighter('tide', 850, -1)];
    this.state = 'title';
    this.round = 1;
    this.timer = ROUND_TIME;
    this.stateT = 0;
    this.banner = null;
    this.matchWinner = null;
    this.time = 0;
    this.frozen = false;
    this.slowmo = 0;
    this.paused = false;
    window.__game = this;
  }

  startMatch() {
    this.fighters = [
      new Fighter(this.p1Id, 430, 1),
      new Fighter(this.p2Id, 850, -1),
    ];
    this.round = 1;
    this.matchWinner = null;
    this.world.reset();
    this.startRound();
  }

  startRound() {
    const [a, b] = this.fighters;
    a.reset(430, 1);
    b.reset(850, -1);
    a.wins = this.roundWins(0);
    b.wins = this.roundWins(1);
    this.timer = ROUND_TIME;
    this.state = 'intro';
    this.stateT = 0;
    this.banner = { text: `ROUND ${this.round}`, sub: `${a.def.name} vs ${b.def.name}`, color: '#ffd23e' };
    this.audio.bell();
  }

  roundWins(i) {
    return this.fighters[i] ? this.fighters[i].wins : 0;
  }

  endRound(winner, reason) {
    const [a, b] = this.fighters;
    const loser = winner === a ? b : a;
    winner.wins++;
    winner.state = 'win';
    winner.stateT = 0;
    if (loser.state !== 'ko') {
      loser.state = 'ko';
      loser.stateT = 0;
      loser.vy = -5;
      loser.onGround = false;
    }
    this.state = 'roundEnd';
    this.stateT = 0;
    this.slowmo = 45;
    this.banner = reason === 'time'
      ? { text: 'TIME UP', sub: `${winner.def.name} takes the round`, color: '#ffd23e' }
      : { text: 'K.O.!', sub: `${winner.def.name} takes the round`, color: '#ff5a3c' };
    this.audio.ko();
    this.world.shake(10);
  }

  endMatch() {
    this.matchWinner = this.fighters[0].wins > this.fighters[1].wins ? this.fighters[0] : this.fighters[1];
    this.state = 'matchEnd';
    this.stateT = 0;
    this.banner = null;
    this.audio.win();
  }

  // Resolve melee hits for this frame.
  resolveHits() {
    const [a, b] = this.fighters;
    for (const [atk, def] of [[a, b], [b, a]]) {
      if (atk.state !== 'attack' || atk.moveHit || !atk.move) continue;
      const box = atk.attackBox();
      if (!box) continue;
      const body = def.bodyBox();
      const overlap = box.x < body.x + body.w && box.x + box.w > body.x
        && box.y < body.y + body.h && box.y + box.h > body.y;
      if (overlap) {
        atk.moveHit = true;
        def.takeHit(Game.MOVES[atk.move], atk, this.world, this.audio);
      }
    }
  }

  pushApart() {
    const [a, b] = this.fighters;
    if (a.state === 'ko' || b.state === 'ko') return;
    const minDist = 52;
    const d = b.x - a.x;
    if (Math.abs(d) < minDist && a.onGround && b.onGround) {
      const push = (minDist - Math.abs(d)) / 2;
      const dir = d >= 0 ? 1 : -1;
      a.x = Math.max(ARENA.left, a.x - push * dir);
      b.x = Math.min(ARENA.right, b.x + push * dir);
    }
  }

  update() {
    this.stateT++;
    const input = this.input;

    // Global keys.
    if (input.justPressed('KeyM')) this.audio.toggleMute();
    if (input.justPressed('KeyC') && (this.state === 'title' || this.state === 'fight')) {
      this.cpu = !this.cpu;
    }
    if (input.justPressed('KeyR') && this.state !== 'title') this.startMatch();
    if (input.justPressed('KeyP') && (this.state === 'fight' || this.state === 'intro')) {
      this.paused = !this.paused;
    }

    if (this.state === 'title') {
      // Fighter select: click a card to pick P1.
      if (input.clickedIn(330, 280, 250, 110)) { this.p1Id = 'ember'; this.p2Id = 'tide'; }
      if (input.clickedIn(700, 280, 250, 110)) { this.p1Id = 'tide'; this.p2Id = 'ember'; }
      if (input.clickedIn(CANVAS_W / 2 - 130, 430, 260, 64) || input.justPressed('Enter')) {
        this.audio.ensure();
        this.startMatch();
      }
      this.idleAnimate();
      return;
    }

    if (this.state === 'matchEnd') {
      if (input.clickedIn(CANVAS_W / 2 - 130, 420, 260, 64)) this.startMatch();
      this.idleAnimate();
      return;
    }

    if (this.paused) return;

    if (this.slowmo > 0) {
      this.slowmo--;
      if (this.state === 'roundEnd' && this.slowmo % 3 !== 0) return; // KO slow-down
    }

    if (this.state === 'intro') {
      if (this.stateT >= 75) {
        this.state = 'fight';
        this.stateT = 0;
        this.banner = { text: 'FIGHT!', sub: null, color: '#ffd23e' };
        this.bannerT = 0;
      }
      this.idleAnimate();
      return;
    }

    if (this.state === 'roundEnd') {
      this.world.update(this.fighters, this.audio);
      if (this.stateT >= 130) {
        const [a, b] = this.fighters;
        if (a.wins >= ROUNDS_TO_WIN || b.wins >= ROUNDS_TO_WIN) this.endMatch();
        else {
          if (!this.replayRound) this.round++;
          this.replayRound = false;
          this.startRound();
        }
      }
      return;
    }

    // state === 'fight'
    if (this.world.hitstop > 0) {
      this.world.hitstop--;
      return;
    }
    this.timer -= 1 / 60;
    if (this.banner && this.stateT > 45) this.banner = null;

    const [a, b] = this.fighters;
    a.update(input, 0, b, this.world, this.audio, null);
    b.update(input, 1, a, this.world, this.audio, this.cpu ? this.cpuBrain : null);
    this.resolveHits();
    this.pushApart();
    this.world.update(this.fighters, this.audio);

    // Ambient embers drifting off the pier lanterns.
    if (this.time % 90 === 0) this.world.addEmbers(640 + (Math.random() - 0.5) * 800, GROUND_Y - 110, '#ff9a3c', 3);

    const dead = a.health <= 0 ? a : b.health <= 0 ? b : null;
    if (dead) {
      const winner = dead === a ? b : a;
      this.endRound(winner, 'ko');
      return;
    }
    if (this.timer <= 0) {
      this.timer = 0;
      if (a.health === b.health) {
        // Draw: replay the round, no win awarded.
        this.state = 'roundEnd';
        this.stateT = 0;
        this.replayRound = true;
        this.banner = { text: 'DRAW', sub: 'Round replayed', color: '#fff' };
      } else {
        this.endRound(a.health > b.health ? a : b, 'time');
      }
    }
  }

  idleAnimate() {
    // Keep the title / end screens alive: fighters idle, particles drift.
    const [a, b] = this.fighters;
    a.stateT++;
    b.stateT++;
    if (this.state === 'title') {
      a.state = 'idle';
      b.state = 'idle';
    }
    this.world.update(this.fighters, this.audio);
  }

  render() {
    const ctx = this.ctx;
    const t = this.frozen ? 100 : this.time;
    ctx.save();
    const off = this.world.shakeOffset();
    ctx.translate(off.x, off.y);
    drawStage(ctx, t);
    drawWorld(ctx, this.world);
    for (const f of this.fighters) drawFighter(ctx, f, t);
    ctx.restore();

    if (this.state !== 'title') drawHUD(ctx, this);
    if (this.banner && (this.state === 'intro' || this.state === 'fight' || this.state === 'roundEnd')) {
      drawBanner(ctx, this.banner.text, this.banner.sub, this.banner.color);
    }
    if (this.state === 'title') drawTitle(ctx, this, t);
    if (this.state === 'matchEnd') drawMatchEnd(ctx, this);
    if (this.paused && this.state === 'fight') {
      drawBanner(ctx, 'PAUSED', 'press P to resume', '#fff');
    }
    if (this.state === 'fight' && this.cpu) {
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CPU controlling Tide — press C for 2-player', CANVAS_W / 2, CANVAS_H - 52);
    }
  }

  frame() {
    if (!this.frozen) {
      this.time++;
      this.update();
    }
    this.render();
    this.input.endFrame();
  }
}

// Static move table for resolveHits (kept off the instance for clarity).
import { MOVES } from './config.js';
Game.MOVES = MOVES;

const game = new Game();
const shot = shotFromURL();
if (shot) applyShot(game, shot);

function loop() {
  game.frame();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
