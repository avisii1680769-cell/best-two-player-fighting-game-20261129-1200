// Ember Clash — projectiles, particles, hit sparks, screen shake and the
// floating damage numbers. Everything transient lives here, nothing else.
import { ARENA, BODY_W, MOVES, PROJECTILE_R, PROJECTILE_SPEED } from './config.js';

export class World {
  constructor() {
    this.projectiles = [];
    this.particles = [];
    this.floaters = [];
    this.shakeMag = 0;
    this.hitstop = 0; // frames the fight freezes on a hit
    this.time = 0;
  }

  reset() {
    this.projectiles = [];
    this.particles = [];
    this.floaters = [];
    this.shakeMag = 0;
    this.hitstop = 0;
  }

  shake(mag) {
    this.shakeMag = Math.max(this.shakeMag, mag);
  }

  addSpark(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 2 + Math.random() * 6;
      this.particles.push({
        kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1,
        life: 10 + Math.random() * 8, maxLife: 18, color, size: 2 + Math.random() * 3,
      });
    }
  }

  addEmbers(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        kind: 'ember', x: x + (Math.random() - 0.5) * 40, y: y + (Math.random() - 0.5) * 20,
        vx: (Math.random() - 0.5) * 0.6, vy: -0.4 - Math.random() * 0.8,
        life: 40 + Math.random() * 50, maxLife: 90, color, size: 1.5 + Math.random() * 2.5,
      });
    }
  }

  addFloater(x, y, text, color) {
    this.floaters.push({ x, y, text, color, life: 40, maxLife: 40 });
  }

  spawnProjectile(fighter) {
    const move = MOVES.special;
    this.projectiles.push({
      owner: fighter,
      x: fighter.x + fighter.facing * (BODY_W * 0.5 + 20),
      y: fighter.y - 100,
      dir: fighter.facing,
      speed: PROJECTILE_SPEED,
      damage: move.damage,
      color: fighter.def.projectile.color,
      core: fighter.def.projectile.core,
      life: 240,
    });
  }

  // Move projectiles and particles; resolve projectile hits against fighters.
  update(fighters, audio) {
    this.time++;
    if (this.shakeMag > 0) this.shakeMag *= 0.88;
    if (this.shakeMag < 0.2) this.shakeMag = 0;

    for (const p of this.projectiles) {
      p.x += p.dir * p.speed;
      p.life--;
      // Trail.
      if (this.time % 2 === 0) {
        this.particles.push({
          kind: 'ember', x: p.x - p.dir * 10, y: p.y + (Math.random() - 0.5) * 18,
          vx: -p.dir * 1.2, vy: (Math.random() - 0.5) * 0.8,
          life: 14, maxLife: 14, color: p.color, size: 2 + Math.random() * 2,
        });
      }
      for (const f of fighters) {
        if (f === p.owner || f.state === 'ko') continue;
        const box = f.bodyBox();
        if (Math.abs(p.x - (box.x + box.w / 2)) < box.w / 2 + PROJECTILE_R
          && p.y > box.y - 6 && p.y < box.y + box.h + 6) {
          f.takeProjectileHit(p, this, audio);
          p.life = 0;
          break;
        }
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.life > 0
      && p.x > ARENA.left - 40 && p.x < ARENA.right + 40);

    for (const pt of this.particles) {
      pt.x += pt.vx;
      pt.y += pt.vy;
      if (pt.kind === 'spark') pt.vy += 0.25;
      pt.life--;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);

    for (const fl of this.floaters) {
      fl.y -= 1.2;
      fl.life--;
    }
    this.floaters = this.floaters.filter((fl) => fl.life > 0);
  }

  shakeOffset() {
    if (this.shakeMag < 0.3) return { x: 0, y: 0 };
    return {
      x: (Math.random() - 0.5) * this.shakeMag * 2,
      y: (Math.random() - 0.5) * this.shakeMag * 2,
    };
  }
}
