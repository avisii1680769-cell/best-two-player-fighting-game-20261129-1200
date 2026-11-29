// Ember Clash — fighter state, movement, attacks, blocking, damage, meter.
// A fighter is a small state machine: idle / walk / dash / jump / crouch /
// block / attack (startup-active-recovery) / hit / blockstun / ko / win.
import {
  ARENA, BODY_H, BODY_W, DASH_SPEED, DASH_TIME, FIGHTER_DEFS, GRAVITY,
  GROUND_Y, JUMP_VELOCITY, MAX_HEALTH, MAX_METER, MOVES, WALK_SPEED,
} from './config.js';

export class Fighter {
  constructor(defId, x, facing) {
    this.def = FIGHTER_DEFS[defId];
    this.x = x;
    this.y = GROUND_Y; // feet
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = faces right, -1 = faces left
    this.health = MAX_HEALTH;
    this.meter = 0;
    this.wins = 0;
    this.state = 'idle';
    this.stateT = 0; // frames in this state
    this.move = null; // current move key while attacking
    this.moveHit = false; // this attack already landed once
    this.crouching = false;
    this.onGround = true;
    this.dashDir = 0;
    this.walkPhase = 0;
    this.koT = 0;
  }

  get busy() {
    return ['attack', 'hit', 'blockstun', 'ko', 'win'].includes(this.state);
  }

  get blocking() {
    return this.state === 'block';
  }

  reset(x, facing) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.health = MAX_HEALTH;
    this.meter = 0;
    this.state = 'idle';
    this.stateT = 0;
    this.move = null;
    this.moveHit = false;
    this.crouching = false;
    this.onGround = true;
    this.koT = 0;
  }

  startAttack(moveKey) {
    const move = MOVES[moveKey];
    if (move.meterCost > 0 && this.meter < move.meterCost) return false;
    this.meter = Math.max(0, this.meter - move.meterCost);
    this.state = 'attack';
    this.stateT = 0;
    this.move = moveKey;
    this.moveHit = false;
    this.vx = 0;
    return true;
  }

  // Current attack box while the move is in its active frames, else null.
  attackBox() {
    if (this.state !== 'attack' || !this.move) return null;
    const move = MOVES[this.move];
    if (this.stateT < move.startup || this.stateT >= move.startup + move.active) return null;
    const reach = move.range;
    const front = this.x + this.facing * BODY_W * 0.5;
    return {
      x: this.facing === 1 ? front : front - reach,
      y: this.y - BODY_H + (this.move === 'uppercut' ? 20 : 30),
      w: reach,
      h: this.move === 'kick' ? 46 : 60,
    };
  }

  bodyBox() {
    return {
      x: this.x - BODY_W * 0.5,
      y: this.y - BODY_H + (this.crouching ? 44 : 0),
      w: BODY_W,
      h: BODY_H - (this.crouching ? 44 : 0),
    };
  }

  addMeter(n) {
    this.meter = Math.min(MAX_METER, this.meter + n);
  }

  takeHit(move, attacker, world, audio) {
    const blocking = this.blocking && this.facing === -attacker.facing;
    const chip = Math.max(1, Math.round(move.damage * 0.1));
    if (blocking) {
      this.health = Math.max(1, this.health - chip);
      this.state = 'blockstun';
      this.stateT = 0;
      this.vx = -attacker.facing * move.knockback * 0.35;
      this.addMeter(6);
      attacker.addMeter(move.meterGain * 0.5);
      world.addSpark(this.x + attacker.facing * BODY_W * 0.6, this.y - 95, '#9fd8ff', 10);
      world.addFloater(this.x, this.y - BODY_H - 14, `BLOCK ${chip}`, '#9fd8ff');
      world.shake(3);
      audio.block();
      return { blocked: true, damage: chip };
    }
    this.health = Math.max(0, this.health - move.damage);
    this.addMeter(5);
    attacker.addMeter(move.meterGain);
    this.state = 'hit';
    this.stateT = 0;
    this.vx = -attacker.facing * move.knockback * 0.06;
    if (move.launch > 0) {
      this.vy = -move.launch * 0.06 * 10;
      this.onGround = false;
    }
    world.addSpark(this.x - attacker.facing * BODY_W * 0.4, this.y - 100, '#ffd23e', 16);
    world.addFloater(this.x, this.y - BODY_H - 14, `${move.damage}`, '#ffd23e');
    world.shake(5);
    world.hitstop = Math.max(world.hitstop, 3);
    audio.punch(move.damage);
    if (this.health <= 0) {
      this.state = 'ko';
      this.stateT = 0;
      this.vy = -6;
      this.onGround = false;
    }
    return { blocked: false, damage: move.damage };
  }

  takeProjectileHit(proj, world, audio) {
    const blocking = this.blocking && this.facing === -proj.dir;
    if (blocking) {
      this.health = Math.max(1, this.health - 2);
      this.state = 'blockstun';
      this.stateT = 0;
      this.vx = -proj.dir * 6;
      this.addMeter(6);
      world.addSpark(this.x + proj.dir * BODY_W * 0.6, this.y - 95, '#9fd8ff', 12);
      world.addFloater(this.x, this.y - BODY_H - 14, 'BLOCK 2', '#9fd8ff');
      audio.block();
      return true;
    }
    this.health = Math.max(0, this.health - proj.damage);
    this.state = 'hit';
    this.stateT = 0;
    this.vx = -proj.dir * 10;
    world.addSpark(this.x, this.y - 95, proj.color, 18);
    world.addFloater(this.x, this.y - BODY_H - 14, `${proj.damage}`, '#ffd23e');
    world.shake(6);
    world.hitstop = Math.max(world.hitstop, 3);
    audio.punch(proj.damage);
    if (this.health <= 0) {
      this.state = 'ko';
      this.stateT = 0;
      this.vy = -6;
      this.onGround = false;
    }
    return true;
  }

  update(input, player, foe, world, audio, cpu) {
    this.stateT++;
    // Face the foe whenever free on the ground.
    if (this.onGround && !this.busy) this.facing = foe.x >= this.x ? 1 : -1;

    switch (this.state) {
      case 'ko':
        this.koT++;
        this.applyPhysics();
        return;
      case 'win':
        this.applyPhysics();
        return;
      case 'hit': {
        const move = MOVES[foe.move ?? 'jab'];
        const stun = move ? move.hitstun : 10;
        if (this.stateT >= stun && this.onGround) { this.state = 'idle'; this.stateT = 0; }
        this.applyPhysics();
        return;
      }
      case 'blockstun': {
        const move = MOVES[foe.move ?? 'jab'];
        const stun = move ? move.blockstun : 6;
        if (this.stateT >= stun) { this.state = 'idle'; this.stateT = 0; }
        this.applyPhysics();
        return;
      }
      case 'attack': {
        const move = MOVES[this.move];
        const total = move.startup + move.active + move.recovery;
        if (this.stateT >= total) { this.state = 'idle'; this.stateT = 0; this.move = null; }
        this.applyPhysics();
        return;
      }
      default:
        break;
    }

    // --- free states: idle / walk / dash / jump / crouch / block ---
    let moveDir = 0;
    let wantBlock = false;
    let wantJump = false;
    let wantCrouch = false;
    if (cpu) {
      ({ moveDir, wantBlock, wantJump } = cpu.think(this, foe));
    } else {
      if (input.held(player, 'left')) moveDir -= 1;
      if (input.held(player, 'right')) moveDir += 1;
      wantBlock = input.held(player, 'block');
      wantJump = input.justPressed(inputKeys(player).jump);
      wantCrouch = wantBlock && moveDir === -this.facing; // hold block + back = crouch block
    }

    if (this.onGround) {
      if (wantBlock) {
        this.state = 'block';
        this.crouching = wantCrouch;
        this.vx = 0;
      } else if (moveDir !== 0) {
        const dash = cpu ? null : input.takeDash(player);
        if (dash) {
          this.state = 'dash';
          this.stateT = 0;
          this.dashDir = dash === 'left' ? -1 : 1;
          this.vx = this.dashDir * DASH_SPEED;
        } else {
          this.state = 'walk';
          this.vx = moveDir * WALK_SPEED;
          this.walkPhase += 0.25;
        }
      } else {
        this.state = 'idle';
        this.crouching = false;
        this.vx = 0;
      }
      if (wantJump) {
        this.vy = -JUMP_VELOCITY;
        this.onGround = false;
        this.state = 'jump';
        this.stateT = 0;
        audio.jump();
      }
    } else if (moveDir !== 0) {
      this.vx = moveDir * WALK_SPEED * 0.7; // air drift
    }

    if (this.state === 'dash' && this.stateT >= DASH_TIME) {
      this.state = 'idle';
      this.stateT = 0;
      this.vx = 0;
    }

    // Buffered attacks come out the moment the fighter is free.
    if (this.onGround && (this.state === 'idle' || this.state === 'walk' || this.state === 'block')) {
      const moveKey = cpu ? cpu.takeAttack(this, foe) : input.takeBufferedAttack(player);
      if (moveKey) {
        const ok = this.startAttack(moveKey);
        if (ok && MOVES[moveKey].projectile) {
          world.spawnProjectile(this);
          audio.whoosh();
        }
        if (!ok) audio.denied();
      }
    }

    this.applyPhysics();
  }

  applyPhysics() {
    // Gravity and ground.
    if (!this.onGround) {
      this.vy += GRAVITY;
      this.y += this.vy;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.onGround = true;
        if (this.state === 'jump') { this.state = 'idle'; this.stateT = 0; }
      }
    }
    this.x += this.vx;
    // Friction on the ground.
    if (this.onGround && (this.state === 'hit' || this.state === 'blockstun')) this.vx *= 0.82;
    if (this.onGround && this.state === 'ko') this.vx *= 0.9;
    this.x = Math.max(ARENA.left, Math.min(ARENA.right, this.x));
  }
}

function inputKeys(player) {
  return player === 0
    ? { jump: 'KeyW' }
    : { jump: 'ArrowUp' };
}
